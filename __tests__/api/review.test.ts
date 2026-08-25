/**
 * @jest-environment node
 */
import { POST } from '@/app/api/review/route'
import { NextRequest } from 'next/server'
import { clearMemoryStore } from '@/lib/rate-limit'

jest.mock('ai', () => ({
  streamObject: jest.fn().mockReturnValue({
    toTextStreamResponse: jest.fn().mockReturnValue(
      new Response('{"summary":"test"}', {
        status: 200,
        headers: new Headers({ 'Content-Type': 'text/plain; charset=utf-8' }),
      })
    ),
  }),
}))

function makeRequest(body: object | string | null, options: { headers?: Record<string, string> } = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  let bodyContent: string | null = null
  if (typeof body === 'object' && body !== null) {
    bodyContent = JSON.stringify(body)
  } else if (typeof body === 'string') {
    bodyContent = body
  }

  return new NextRequest('http://localhost/api/review', {
    method: 'POST',
    headers,
    body: bodyContent,
  })
}

describe('POST /api/review', () => {
  const OLD_ENV = process.env

  beforeEach(() => {
    clearMemoryStore()
    process.env = {
      ...OLD_ENV,
      ANTHROPIC_API_KEY: 'test-ant-key',
      OPENAI_API_KEY: 'test-openai-key',
      NODE_ENV: 'development',
    }
  })

  afterEach(() => {
    process.env = OLD_ENV
    jest.clearAllMocks()
  })

  it('returns 415 for non-JSON content type', async () => {
    const res = await POST(
      makeRequest({ code: 'let x = 1', language: 'javascript', model: 'claude' }, {
        headers: { 'Content-Type': 'text/plain' },
      })
    )
    expect(res.status).toBe(415)
    const body = await res.json()
    expect(body.error).toContain('Unsupported Media Type')
  })

  it('returns 400 when code is empty', async () => {
    const res = await POST(makeRequest({ code: '', language: 'javascript', model: 'claude' }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toMatch(/empty/i)
  })

  it('returns 400 when code exceeds 10,000 characters', async () => {
    const hugeCode = 'a'.repeat(10_001)
    const res = await POST(makeRequest({ code: hugeCode, language: 'javascript', model: 'claude' }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toContain('10,000')
  })

  it('returns 400 for unsupported language', async () => {
    const res = await POST(makeRequest({ code: 'echo 1', language: 'bash', model: 'claude' }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toBeDefined()
  })

  it('returns 400 for unsupported model', async () => {
    const res = await POST(makeRequest({ code: 'let x = 1', language: 'javascript', model: 'unknown-model' }))
    expect(res.status).toBe(400)
  })

  it('returns 401 when ANTHROPIC_API_KEY is missing and no BYOK key is provided', async () => {
    delete process.env.ANTHROPIC_API_KEY
    const res = await POST(makeRequest({ code: 'let x = 1', language: 'javascript', model: 'claude' }))
    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body.error).toContain('API key required')
  })

  it('returns 401 when OPENAI_API_KEY is missing and no BYOK key is provided', async () => {
    delete process.env.OPENAI_API_KEY
    const res = await POST(makeRequest({ code: 'let x = 1', language: 'javascript', model: 'gpt4o' }))
    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body.error).toContain('API key required')
  })

  it('successfully streams review using client-provided BYOK key when server ANTHROPIC_API_KEY is not set', async () => {
    delete process.env.ANTHROPIC_API_KEY
    const res = await POST(
      makeRequest({
        code: 'function add(a, b) { return a + b }',
        language: 'javascript',
        model: 'claude',
        apiKey: 'sk-ant-custom-client-key-12345',
      })
    )
    expect(res.status).toBe(200)
    const { streamObject } = await import('ai')
    expect(streamObject).toHaveBeenCalled()
  })

  it('successfully streams review using client-provided BYOK key when server OPENAI_API_KEY is not set', async () => {
    delete process.env.OPENAI_API_KEY
    const res = await POST(
      makeRequest({
        code: 'function add(a, b) { return a + b }',
        language: 'javascript',
        model: 'gpt4o',
        apiKey: 'sk-custom-openai-client-key-12345',
      })
    )
    expect(res.status).toBe(200)
    const { streamObject } = await import('ai')
    expect(streamObject).toHaveBeenCalled()
  })

  it('returns 413 when payload exceeds 51,200 bytes (multibyte character test)', async () => {
    // 18,000 '✨' characters * 3 UTF-8 bytes = 54,000 bytes > 51,200 bytes.
    const multibytePayload = {
      code: 'const sparkles = "' + '✨'.repeat(18000) + '"',
      language: 'javascript',
      model: 'claude',
    }
    const res = await POST(makeRequest(multibytePayload))
    expect(res.status).toBe(413)
    const body = await res.json()
    expect(body.error).toContain('Payload too large')
  })

  it('returns 413 when Content-Length header indicates oversized payload early', async () => {
    const res = await POST(
      makeRequest(
        { code: 'let x = 1', language: 'javascript', model: 'claude' },
        { headers: { 'content-length': '60000' } }
      )
    )
    expect(res.status).toBe(413)
    const body = await res.json()
    expect(body.error).toContain('Payload too large')
  })

  it('returns 400 when high-confidence secrets are present and allowSecrets is not set (and retains rate limit headers)', async () => {
    const secretCode = 'const awsKey = "AKIA1234567890ABCDEF";\nconsole.log(awsKey);'
    const res = await POST(makeRequest({ code: secretCode, language: 'javascript', model: 'claude' }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toContain('Potential secret or sensitive credential detected')
    expect(body.categories).toContain('AWS Access Key ID')
    expect(res.headers.get('X-RateLimit-Policy')).toBe('ip')
    expect(res.headers.get('X-RateLimit-Remaining')).toBeDefined()
  })

  it('allows submission when secrets are detected if allowSecrets: true is confirmed', async () => {
    const secretCode = 'const awsKey = "AKIA1234567890ABCDEF";\nconsole.log(awsKey);'
    const res = await POST(
      makeRequest({
        code: secretCode,
        language: 'javascript',
        model: 'claude',
        allowSecrets: true,
      })
    )
    expect(res.status).toBe(200)
  })

  it('calls streamObject and returns 200 with rate-limit headers on valid request', async () => {
    const { streamObject } = await import('ai')
    const res = await POST(
      makeRequest(
        { code: 'let x = 1', language: 'javascript', model: 'claude' },
        { headers: { 'x-forwarded-for': '192.168.1.100' } }
      )
    )
    expect(streamObject).toHaveBeenCalled()
    expect(res.status).toBe(200)
    expect(res.headers.get('X-RateLimit-Policy')).toBe('ip')
    expect(res.headers.get('X-RateLimit-Remaining')).toBeDefined()
  })

  it('enforces rate limit and returns 429 after quota is exhausted', async () => {
    const ip = '10.0.0.99'
    for (let i = 0; i < 10; i++) {
      await POST(
        makeRequest(
          { code: 'let x = 1', language: 'javascript', model: 'claude' },
          { headers: { 'x-forwarded-for': ip } }
        )
      )
    }

    const blocked = await POST(
      makeRequest(
        { code: 'let x = 1', language: 'javascript', model: 'claude' },
        { headers: { 'x-forwarded-for': ip } }
      )
    )
    expect(blocked.status).toBe(429)
    const body = await blocked.json()
    expect(body.error).toContain('rate limit exceeded')
    expect(blocked.headers.get('Retry-After')).toBeDefined()
  })
})
