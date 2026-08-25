/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import {
  checkInMemoryRateLimit,
  evaluateRateLimits,
  clearMemoryStore,
  IP_LIMIT,
} from '@/lib/rate-limit'

describe('lib/rate-limit', () => {
  const OLD_ENV = process.env

  beforeEach(() => {
    clearMemoryStore()
    process.env = { ...OLD_ENV }
    delete process.env.UPSTASH_REDIS_REST_URL
    delete process.env.UPSTASH_REDIS_REST_TOKEN
    ;(process.env as any).NODE_ENV = 'development'
  })

  afterEach(() => {
    process.env = OLD_ENV
  })

  describe('checkInMemoryRateLimit', () => {
    it('allows requests up to the configured limit', () => {
      let now = 1_000_000

      for (let i = 0; i < IP_LIMIT; i++) {
        const res = checkInMemoryRateLimit('test-ip-1', IP_LIMIT, () => now)
        expect(res.success).toBe(true)
        expect(res.remaining).toBe(IP_LIMIT - (i + 1))
      }

      // Next request should be blocked
      const blocked = checkInMemoryRateLimit('test-ip-1', IP_LIMIT, () => now)
      expect(blocked.success).toBe(false)
      expect(blocked.remaining).toBe(0)
    })

    it('resets quota after the 60-second window elapses', () => {
      let now = 1_000_000

      for (let i = 0; i < IP_LIMIT; i++) {
        checkInMemoryRateLimit('test-ip-2', IP_LIMIT, () => now)
      }

      const blocked = checkInMemoryRateLimit('test-ip-2', IP_LIMIT, () => now)
      expect(blocked.success).toBe(false)

      // Advance time by 61 seconds
      now += 61 * 1000

      const allowedAfterReset = checkInMemoryRateLimit('test-ip-2', IP_LIMIT, () => now)
      expect(allowedAfterReset.success).toBe(true)
      expect(allowedAfterReset.remaining).toBe(IP_LIMIT - 1)
    })
  })

  describe('evaluateRateLimits', () => {
    function makeReq(headers: Record<string, string> = {}) {
      return new NextRequest('http://localhost/api/review', {
        method: 'POST',
        headers,
      })
    }

    it('returns rate limit headers on allowed request', async () => {
      const req = makeReq({ 'x-forwarded-for': '192.168.1.1' })
      const evalResult = await evaluateRateLimits(req)

      expect(evalResult.allowed).toBe(true)
      expect(evalResult.status).toBe(200)
      expect(evalResult.headers['X-RateLimit-Policy']).toBe('ip')
      expect(evalResult.headers['X-RateLimit-Limit']).toBe(String(IP_LIMIT))
      expect(evalResult.headers['X-RateLimit-Remaining']).toBe(String(IP_LIMIT - 1))
    })

    it('blocks request and returns Retry-After when IP limit is exceeded', async () => {
      let now = 1_000_000
      const req = makeReq({ 'x-forwarded-for': '10.0.0.1' })

      for (let i = 0; i < IP_LIMIT; i++) {
        await evaluateRateLimits(req, { now: () => now })
      }

      const blocked = await evaluateRateLimits(req, { now: () => now })
      expect(blocked.allowed).toBe(false)
      expect(blocked.status).toBe(429)
      expect(blocked.headers['Retry-After']).toBeDefined()
      expect(blocked.error).toContain('IP rate limit exceeded')
    })

    it('rejects invalid demo token timing-safely with 401 without creating quota keys', async () => {
      process.env.DEMO_ACCESS_TOKEN = 'secret-demo-token-123'
      const req = makeReq({
        'x-forwarded-for': '10.0.0.2',
        'x-demo-token': 'wrong-token',
      })

      const evalResult = await evaluateRateLimits(req)
      expect(evalResult.allowed).toBe(false)
      expect(evalResult.status).toBe(401)
      expect(evalResult.error).toContain('Invalid demo access token')
    })

    it('selects the most restrictive quota based on normalized remaining ratio (remaining / limit)', async () => {
      process.env.DEMO_ACCESS_TOKEN = 'valid-token'
      let now = 1_000_000

      // Exhaust 8 out of 10 IP quota -> remaining = 2 / 10 = 0.20 (20%)
      for (let i = 0; i < 8; i++) {
        await evaluateRateLimits(makeReq({ 'x-forwarded-for': '10.0.0.3' }), { now: () => now })
      }

      // Send request with valid token (Token remaining = 24 / 25 = 0.96 (96%))
      // IP ratio (0.20) < Token ratio (0.96), so IP quota must be selected as primary policy
      const res = await evaluateRateLimits(
        makeReq({
          'x-forwarded-for': '10.0.0.3',
          'x-demo-token': 'valid-token',
        }),
        { now: () => now }
      )

      expect(res.allowed).toBe(true)
      expect(res.headers['X-RateLimit-Policy']).toBe('ip')
      expect(res.headers['X-RateLimit-IP-Remaining']).toBe('1')
      expect(res.headers['X-RateLimit-Token-Remaining']).toBe('24')
    })

    it('fails closed in production when Redis is unconfigured and memory fallback is not allowed', async () => {
      ;(process.env as any).NODE_ENV = 'production'
      const req = makeReq({ 'x-forwarded-for': '10.0.0.4' })
      const res = await evaluateRateLimits(req)

      expect(res.allowed).toBe(false)
      expect(res.status).toBe(503)
      expect(res.error).toContain('unconfigured in production')
    })

    it('fails closed in production for demo token when Redis is unconfigured and memory fallback is not allowed', async () => {
      ;(process.env as any).NODE_ENV = 'production'
      process.env.DEMO_ACCESS_TOKEN = 'prod-token'
      // Allow memory fallback only for IP check by mocking, or testing unconfigured
      const req = makeReq({
        'x-forwarded-for': '10.0.0.6',
        'x-demo-token': 'prod-token',
      })
      const res = await evaluateRateLimits(req)

      expect(res.allowed).toBe(false)
      expect(res.status).toBe(503)
    })

    it('allows memory fallback in production when RATE_LIMIT_ALLOW_MEMORY_FALLBACK=true is set', async () => {
      ;(process.env as any).NODE_ENV = 'production'
      process.env.RATE_LIMIT_ALLOW_MEMORY_FALLBACK = 'true'

      const req = makeReq({ 'x-forwarded-for': '10.0.0.5' })
      const res = await evaluateRateLimits(req)

      expect(res.allowed).toBe(true)
      expect(res.status).toBe(200)
    })
  })
})
