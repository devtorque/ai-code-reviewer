/**
 * @jest-environment node
 */
import { POST } from '@/app/api/review/route'
import { NextRequest } from 'next/server'

jest.mock('ai', () => ({
  streamObject: jest.fn().mockReturnValue({
    toTextStreamResponse: jest.fn().mockReturnValue(
      new Response('{"qualityScore":8}', { status: 200 })
    ),
  }),
}))

jest.mock('@ai-sdk/anthropic', () => ({
  anthropic: jest.fn().mockReturnValue({ id: 'mock-anthropic' }),
}))

jest.mock('@ai-sdk/openai', () => ({
  openai: jest.fn().mockReturnValue({ id: 'mock-openai' }),
}))

jest.mock('ollama-ai-provider', () => ({
  createOllama: jest.fn().mockReturnValue(
    jest.fn().mockReturnValue({ id: 'mock-ollama' })
  ),
}))

function makeRequest(body: object) {
  return new NextRequest('http://localhost/api/review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/review', () => {
  const OLD_ENV = process.env

  beforeEach(() => {
    process.env = { ...OLD_ENV, ANTHROPIC_API_KEY: 'test-key', OPENAI_API_KEY: 'test-key' }
  })

  afterEach(() => {
    process.env = OLD_ENV
    jest.clearAllMocks()
  })

  it('returns 400 when code is empty', async () => {
    const res = await POST(makeRequest({ code: '', language: 'javascript', model: 'claude' }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toMatch(/empty/i)
  })

  it('returns 400 when code is whitespace only', async () => {
    const res = await POST(makeRequest({ code: '   ', language: 'javascript', model: 'claude' }))
    expect(res.status).toBe(400)
  })

  it('returns 400 for unknown model', async () => {
    const res = await POST(makeRequest({ code: 'let x = 1', language: 'javascript', model: 'unknown' }))
    expect(res.status).toBe(400)
  })

  it('returns 500 when ANTHROPIC_API_KEY is missing', async () => {
    delete process.env.ANTHROPIC_API_KEY
    const res = await POST(makeRequest({ code: 'let x = 1', language: 'javascript', model: 'claude' }))
    expect(res.status).toBe(500)
    const body = await res.json()
    expect(body.error).toContain('ANTHROPIC_API_KEY')
  })

  it('returns 500 when OPENAI_API_KEY is missing', async () => {
    delete process.env.OPENAI_API_KEY
    const res = await POST(makeRequest({ code: 'let x = 1', language: 'javascript', model: 'gpt4o' }))
    expect(res.status).toBe(500)
    const body = await res.json()
    expect(body.error).toContain('OPENAI_API_KEY')
  })

  it('calls streamObject and returns its response for claude', async () => {
    const { streamObject } = await import('ai')
    const res = await POST(makeRequest({ code: 'let x = 1', language: 'javascript', model: 'claude' }))
    expect(streamObject).toHaveBeenCalled()
    expect(res.status).toBe(200)
  })
})
