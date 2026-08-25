import crypto from 'crypto'

export const IP_LIMIT = 10
export const TOKEN_LIMIT = 25
export const WINDOW_SECONDS = 60
export const MAX_MEMORY_KEYS = 5000

interface MemoryEntry {
  timestamps: number[]
  lastAccessed: number
}

// Bounded in-memory storage for local development / testing
const memoryStore = new Map<string, MemoryEntry>()

export function clearMemoryStore(): void {
  memoryStore.clear()
}

/**
 * Prunes expired and excess entries from the in-memory map to prevent memory leaks.
 */
function pruneMemoryStore(currentTime: number): void {
  const cutoff = currentTime - WINDOW_SECONDS * 1000
  for (const [key, entry] of memoryStore.entries()) {
    entry.timestamps = entry.timestamps.filter(t => t > cutoff)
    if (entry.timestamps.length === 0) {
      memoryStore.delete(key)
    }
  }

  // If still above capacity cap, evict oldest accessed keys (LRU)
  if (memoryStore.size > MAX_MEMORY_KEYS) {
    const sortedEntries = Array.from(memoryStore.entries()).sort(
      (a, b) => a[1].lastAccessed - b[1].lastAccessed
    )
    const toDelete = sortedEntries.slice(0, memoryStore.size - MAX_MEMORY_KEYS)
    for (const [k] of toDelete) {
      memoryStore.delete(k)
    }
  }
}

/**
 * Extracts and normalizes client IP from proxy headers.
 */
export function extractClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) {
    const firstIp = forwarded.split(',')[0].trim()
    if (firstIp) return firstIp
  }

  const realIp = req.headers.get('x-real-ip')
  if (realIp && realIp.trim()) {
    return realIp.trim()
  }

  return 'anonymous-unknown'
}

export interface RateLimitCheckResult {
  success: boolean
  limit: number
  remaining: number
  reset: number
  isUnavailable?: boolean
}

/**
 * Sliding window rate limiter using in-memory tracking with testable clock injection.
 */
export function checkInMemoryRateLimit(
  key: string,
  limit: number,
  nowFn: () => number = Date.now
): RateLimitCheckResult {
  const currentTime = nowFn()
  pruneMemoryStore(currentTime)

  const cutoff = currentTime - WINDOW_SECONDS * 1000
  let entry = memoryStore.get(key)

  if (!entry) {
    entry = { timestamps: [], lastAccessed: currentTime }
    memoryStore.set(key, entry)
  }

  entry.lastAccessed = currentTime
  entry.timestamps = entry.timestamps.filter(t => t > cutoff)

  const oldestTimestamp = entry.timestamps[0] || currentTime
  const reset = Math.ceil((oldestTimestamp + WINDOW_SECONDS * 1000) / 1000)

  if (entry.timestamps.length >= limit) {
    return {
      success: false,
      limit,
      remaining: 0,
      reset,
    }
  }

  entry.timestamps.push(currentTime)

  return {
    success: true,
    limit,
    remaining: Math.max(0, limit - entry.timestamps.length),
    reset: Math.ceil((entry.timestamps[0] + WINDOW_SECONDS * 1000) / 1000),
  }
}

export interface RateLimitEvaluation {
  allowed: boolean
  status: number
  error?: string
  headers: Record<string, string>
}

/**
 * Comprehensive rate limiter supporting independent dual-quotas (IP + Demo Token),
 * Upstash Redis / In-Memory fallback, environment-aware fail-closed/open policy,
 * and normalized capacity ratio headers.
 */
export async function evaluateRateLimits(
  req: Request,
  options?: { now?: () => number }
): Promise<RateLimitEvaluation> {
  const now = options?.now || Date.now
  const ip = extractClientIp(req)
  const isProduction = process.env.NODE_ENV === 'production'
  const allowMemoryFallback = process.env.RATE_LIMIT_ALLOW_MEMORY_FALLBACK === 'true'

  const hasUpstashConfig = Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  )

  let ipResult: RateLimitCheckResult

  if (hasUpstashConfig) {
    try {
      const { Redis } = await import('@upstash/redis')
      const { Ratelimit } = await import('@upstash/ratelimit')

      const redis = new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL!,
        token: process.env.UPSTASH_REDIS_REST_TOKEN!,
      })
      const ratelimit = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(IP_LIMIT, `${WINDOW_SECONDS} s`),
        prefix: 'ai-reviewer:ip',
      })
      const res = await ratelimit.limit(ip)
      ipResult = {
        success: res.success,
        limit: res.limit,
        remaining: res.remaining,
        reset: Math.ceil(res.reset / 1000),
      }
    } catch {
      if (isProduction && !allowMemoryFallback) {
        return {
          allowed: false,
          status: 503,
          error: 'Rate limiting service unavailable',
          headers: {},
        }
      }
      ipResult = checkInMemoryRateLimit(`ip:${ip}`, IP_LIMIT, now)
    }
  } else {
    if (isProduction && !allowMemoryFallback) {
      return {
        allowed: false,
        status: 503,
        error: 'Rate limiting service unconfigured in production',
        headers: {},
      }
    }
    ipResult = checkInMemoryRateLimit(`ip:${ip}`, IP_LIMIT, now)
  }

  // If IP limit exceeded, reject immediately
  if (!ipResult.success) {
    const retryAfter = Math.max(1, ipResult.reset - Math.ceil(now() / 1000))
    return {
      allowed: false,
      status: 429,
      error: 'IP rate limit exceeded. Please wait before submitting more reviews.',
      headers: {
        'X-RateLimit-Policy': 'ip',
        'X-RateLimit-Limit': String(ipResult.limit),
        'X-RateLimit-Remaining': String(ipResult.remaining),
        'X-RateLimit-Reset': String(ipResult.reset),
        'Retry-After': String(retryAfter),
      },
    }
  }

  // Check demo token if supplied in headers
  const demoTokenHeader = req.headers.get('x-demo-token')
  let tokenResult: RateLimitCheckResult | null = null

  if (demoTokenHeader) {
    const provided = Buffer.from(demoTokenHeader)
    const expected = Buffer.from(process.env.DEMO_ACCESS_TOKEN ?? '')

    const isValidToken =
      expected.length > 0 &&
      provided.length === expected.length &&
      crypto.timingSafeEqual(provided, expected)

    if (!isValidToken) {
      return {
        allowed: false,
        status: 401,
        error: 'Invalid demo access token',
        headers: {},
      }
    }

    const hashedToken = crypto.createHash('sha256').update(demoTokenHeader).digest('hex')

    if (hasUpstashConfig) {
      try {
        const { Redis } = await import('@upstash/redis')
        const { Ratelimit } = await import('@upstash/ratelimit')

        const redis = new Redis({
          url: process.env.UPSTASH_REDIS_REST_URL!,
          token: process.env.UPSTASH_REDIS_REST_TOKEN!,
        })
        const ratelimit = new Ratelimit({
          redis,
          limiter: Ratelimit.slidingWindow(TOKEN_LIMIT, `${WINDOW_SECONDS} s`),
          prefix: 'ai-reviewer:demo-token',
        })
        const res = await ratelimit.limit(hashedToken)
        tokenResult = {
          success: res.success,
          limit: res.limit,
          remaining: res.remaining,
          reset: Math.ceil(res.reset / 1000),
        }
      } catch {
        if (isProduction && !allowMemoryFallback) {
          return {
            allowed: false,
            status: 503,
            error: 'Rate limiting service unavailable',
            headers: {},
          }
        }
        tokenResult = checkInMemoryRateLimit(`demo-token:${hashedToken}`, TOKEN_LIMIT, now)
      }
    } else {
      if (isProduction && !allowMemoryFallback) {
        return {
          allowed: false,
          status: 503,
          error: 'Rate limiting service unconfigured in production',
          headers: {},
        }
      }
      tokenResult = checkInMemoryRateLimit(`demo-token:${hashedToken}`, TOKEN_LIMIT, now)
    }

    if (!tokenResult.success) {
      const retryAfter = Math.max(1, tokenResult.reset - Math.ceil(now() / 1000))
      return {
        allowed: false,
        status: 429,
        error: 'Demo token rate limit exceeded. Please wait before submitting more reviews.',
        headers: {
          'X-RateLimit-Policy': 'demo-token',
          'X-RateLimit-Limit': String(tokenResult.limit),
          'X-RateLimit-Remaining': String(tokenResult.remaining),
          'X-RateLimit-Reset': String(tokenResult.reset),
          'X-RateLimit-IP-Remaining': String(ipResult.remaining),
          'X-RateLimit-Token-Remaining': String(tokenResult.remaining),
          'Retry-After': String(retryAfter),
        },
      }
    }
  }

  // Calculate normalized remaining capacity ratio (remaining / limit) to find the most restrictive quota
  let primaryQuota = ipResult
  let primaryPolicy = 'ip'

  if (tokenResult) {
    const ipRatio = ipResult.remaining / ipResult.limit
    const tokenRatio = tokenResult.remaining / tokenResult.limit

    if (tokenRatio < ipRatio) {
      primaryQuota = tokenResult
      primaryPolicy = 'demo-token'
    }
  }

  const headers: Record<string, string> = {
    'X-RateLimit-Policy': primaryPolicy,
    'X-RateLimit-Limit': String(primaryQuota.limit),
    'X-RateLimit-Remaining': String(primaryQuota.remaining),
    'X-RateLimit-Reset': String(primaryQuota.reset),
  }

  if (tokenResult) {
    headers['X-RateLimit-IP-Remaining'] = String(ipResult.remaining)
    headers['X-RateLimit-Token-Remaining'] = String(tokenResult.remaining)
  }

  return {
    allowed: true,
    status: 200,
    headers,
  }
}
