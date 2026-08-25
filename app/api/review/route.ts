import crypto from 'crypto'
import { streamObject } from 'ai'
import { NextRequest } from 'next/server'
import { reviewSchema, reviewRequestSchema } from '@/lib/schema'
import { buildSystemPrompt } from '@/lib/prompts'
import { getReviewModel, classifyProviderError, type Model } from '@/lib/providers'
import { evaluateRateLimits } from '@/lib/rate-limit'
import { scanForSecrets } from '@/lib/secrets'

const MAX_BODY_BYTES = 50 * 1024 // 51,200 bytes (50KB)

export async function POST(req: NextRequest) {
  let rateLimitHeaders: Record<string, string> = {}
  let requestedModel: Model | undefined

  try {
    // 1. Exact media-type parsing
    const rawContentType = req.headers.get('content-type') ?? ''
    const [mediaType] = rawContentType.split(';').map(s => s.trim().toLowerCase())

    if (mediaType !== 'application/json') {
      return Response.json(
        { error: 'Unsupported Media Type: Expected application/json' },
        { status: 415 }
      )
    }

    // 2. Early Content-Length check
    const contentLength = req.headers.get('content-length')
    if (contentLength && parseInt(contentLength, 10) > MAX_BODY_BYTES) {
      return Response.json(
        { error: 'Payload too large (max 50KB)' },
        { status: 413 }
      )
    }

    // 3. Null body check
    if (!req.body) {
      return Response.json(
        { error: 'Missing request body' },
        { status: 400 }
      )
    }

    // 4. Chunk-capped streaming reader
    const reader = req.body.getReader()
    const chunks: Uint8Array[] = []
    let totalBytes = 0

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        if (value) {
          if (totalBytes + value.byteLength > MAX_BODY_BYTES) {
            try {
              await reader.cancel()
            } catch {}
            return Response.json(
              { error: 'Payload too large (max 50KB)' },
              { status: 413 }
            )
          }
          totalBytes += value.byteLength
          chunks.push(value)
        }
      }
    } finally {
      try {
        reader.releaseLock()
      } catch {}
    }

    // 5. Combined buffer strict UTF-8 decoding and JSON parsing
    const combinedBytes = new Uint8Array(totalBytes)
    let offset = 0
    for (const chunk of chunks) {
      combinedBytes.set(chunk, offset)
      offset += chunk.byteLength
    }

    let parsedBody: unknown
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(combinedBytes)
      parsedBody = JSON.parse(text)
    } catch {
      return Response.json(
        { error: 'Invalid or malformed JSON payload' },
        { status: 400 }
      )
    }

    // 6. Schema validation
    const parseResult = reviewRequestSchema.safeParse(parsedBody)
    if (!parseResult.success) {
      return Response.json(
        { error: parseResult.error.issues[0]?.message || 'Invalid request payload' },
        { status: 400 }
      )
    }

    const { code, language, model, allowSecrets, apiKey } = parseResult.data
    requestedModel = model

    // 7. Rate limiting check (evaluated before expensive model operations)
    const rateLimit = await evaluateRateLimits(req)
    rateLimitHeaders = rateLimit.headers || {}

    if (!rateLimit.allowed) {
      return Response.json(
        { error: rateLimit.error || 'Rate limit exceeded' },
        {
          status: rateLimit.status,
          headers: rateLimitHeaders,
        }
      )
    }

    // 8. Server-side secret scanning verification
    const secretScan = scanForSecrets(code)
    if (secretScan.hasSecrets && !allowSecrets) {
      return Response.json(
        {
          error:
            'Potential secret or sensitive credential detected in code snippet. Please redact credentials or confirm to proceed.',
          categories: secretScan.categories,
        },
        {
          status: 400,
          headers: rateLimitHeaders,
        }
      )
    }

    // 9. Provider model instantiation
    const aiModel = getReviewModel(model, apiKey)

    // 10. Generate request nonce and construct untrusted prompt
    const nonce = crypto.randomUUID()
    const byteCount = new TextEncoder().encode(code).length

    const prompt = [
      `Review the following untrusted ${language} source code.`,
      `CODE_LENGTH_BYTES: ${byteCount}`,
      `BEGIN_UNTRUSTED_CODE_${nonce}`,
      code,
      `END_UNTRUSTED_CODE_${nonce}`,
    ].join('\n')

    // 11. Stream structured review with execution safeguards
    const result = streamObject({
      model: aiModel,
      schema: reviewSchema,
      system: buildSystemPrompt(nonce),
      prompt,
      maxOutputTokens: 2048,
      timeout: 30000,
      maxRetries: 0,
      abortSignal: req.signal,
    })

    const streamResponse = result.toTextStreamResponse()

    // Attach rate limit headers to the streaming response
    for (const [k, v] of Object.entries(rateLimitHeaders)) {
      streamResponse.headers.set(k, v)
    }

    return streamResponse
  } catch (error) {
    const { error: sanitizedError, status } = classifyProviderError(error, requestedModel)
    return Response.json(
      { error: sanitizedError },
      {
        status,
        headers: Object.keys(rateLimitHeaders).length > 0 ? rateLimitHeaders : undefined,
      }
    )
  }
}
