import {
  getModelId,
  getReviewModel,
  MissingApiKeyError,
  classifyProviderError,
} from '@/lib/providers'

jest.mock('@ai-sdk/anthropic', () => ({
  anthropic: jest.fn((id: string) => ({ id, provider: 'anthropic' })),
  createAnthropic: jest.fn((opts: { apiKey: string }) =>
    jest.fn((id: string) => ({ id, provider: 'anthropic-custom', apiKey: opts.apiKey }))
  ),
}))

jest.mock('@ai-sdk/openai', () => ({
  openai: jest.fn((id: string) => ({ id, provider: 'openai' })),
  createOpenAI: jest.fn((opts: { apiKey: string }) =>
    jest.fn((id: string) => ({ id, provider: 'openai-custom', apiKey: opts.apiKey }))
  ),
}))

jest.mock('ollama-ai-provider', () => ({
  createOllama: jest.fn((opts: { baseURL: string }) =>
    jest.fn((id: string) => ({ id, provider: 'ollama', baseURL: opts.baseURL }))
  ),
}))

describe('lib/providers', () => {
  const OLD_ENV = process.env

  beforeEach(() => {
    jest.clearAllMocks()
    process.env = { ...OLD_ENV }
  })

  afterEach(() => {
    process.env = OLD_ENV
  })

  describe('getModelId', () => {
    it('returns default model IDs when no env override is present', () => {
      expect(getModelId('claude')).toBe('claude-sonnet-4-6')
      expect(getModelId('gpt4o')).toBe('gpt-4o')
      expect(getModelId('ollama')).toBe('codellama')
    })

    it('returns overridden model IDs when env variables are set', () => {
      process.env.ANTHROPIC_MODEL = 'claude-3-5-haiku-20241022'
      process.env.OPENAI_MODEL = 'gpt-4o-mini'
      process.env.OLLAMA_MODEL = 'deepseek-coder'

      expect(getModelId('claude')).toBe('claude-3-5-haiku-20241022')
      expect(getModelId('gpt4o')).toBe('gpt-4o-mini')
      expect(getModelId('ollama')).toBe('deepseek-coder')
    })
  })

  describe('getReviewModel', () => {
    it('instantiates claude with server env key', () => {
      process.env.ANTHROPIC_API_KEY = 'sk-ant-test'
      const model = getReviewModel('claude')
      expect(model).toBeDefined()
    })

    it('instantiates claude with client BYOK key', () => {
      delete process.env.ANTHROPIC_API_KEY
      const model = getReviewModel('claude', 'custom-key')
      expect(model).toBeDefined()
    })

    it('throws MissingApiKeyError when claude key is missing', () => {
      delete process.env.ANTHROPIC_API_KEY
      expect(() => getReviewModel('claude')).toThrow(MissingApiKeyError)
    })

    it('instantiates gpt4o with server env key', () => {
      process.env.OPENAI_API_KEY = 'sk-test'
      const model = getReviewModel('gpt4o')
      expect(model).toBeDefined()
    })

    it('instantiates gpt4o with client BYOK key', () => {
      delete process.env.OPENAI_API_KEY
      const model = getReviewModel('gpt4o', 'custom-openai-key')
      expect(model).toBeDefined()
    })

    it('throws MissingApiKeyError when gpt4o key is missing', () => {
      delete process.env.OPENAI_API_KEY
      expect(() => getReviewModel('gpt4o')).toThrow(MissingApiKeyError)
    })

    it('instantiates ollama without requiring api key', () => {
      const model = getReviewModel('ollama')
      expect(model).toBeDefined()
    })
  })

  describe('classifyProviderError', () => {
    it('classifies MissingApiKeyError as 401 BYOK prompt', () => {
      const result = classifyProviderError(new MissingApiKeyError('claude'))
      expect(result.status).toBe(401)
      expect(result.error).toContain('API key required')
    })

    it('classifies 401 status as authentication failure', () => {
      const result = classifyProviderError({ status: 401, message: 'Unauthorized' })
      expect(result.status).toBe(401)
      expect(result.error).toContain('Authentication failed')
    })

    it('classifies 429 status as rate limit exceeded', () => {
      const result = classifyProviderError({ statusCode: 429, message: 'Too Many Requests' })
      expect(result.status).toBe(429)
      expect(result.error).toContain('rate limit or quota')
    })

    it('classifies 504 / timeout as 504 timeout', () => {
      const result = classifyProviderError({ status: 504, message: 'Gateway Timeout' })
      expect(result.status).toBe(504)
      expect(result.error).toContain('timed out')
    })

    it('classifies message containing timeout as 504', () => {
      const result = classifyProviderError(new Error('Request aborted due to timeout'))
      expect(result.status).toBe(504)
    })

    it('classifies ECONNREFUSED as 502 with ollama serve instructions', () => {
      const result = classifyProviderError(new Error('connect ECONNREFUSED 127.0.0.1:11434'))
      expect(result.status).toBe(502)
      expect(result.error).toContain('Cannot connect to Ollama')
      expect(result.error).toContain('ollama serve')
    })

    it('classifies model not found errors as 502 with ollama pull instructions', () => {
      const result = classifyProviderError(new Error('model "codellama" not found, try pulling it first'), 'ollama')
      expect(result.status).toBe(502)
      expect(result.error).toContain('is not downloaded')
      expect(result.error).toContain('ollama pull codellama')
    })

    it('classifies Ollama out of memory errors as 502 with context reduction advice', () => {
      const result = classifyProviderError(new Error('CUDA error: out of memory'), 'ollama')
      expect(result.status).toBe(502)
      expect(result.error).toContain('ran out of memory')
    })

    it('classifies general Ollama provider error as 502 with actionable check instructions', () => {
      const result = classifyProviderError(new Error('Failed to generate stream from provider'), 'ollama')
      expect(result.status).toBe(502)
      expect(result.error).toContain('Ollama review failed')
      expect(result.error).toContain('ollama serve')
    })

    it('classifies unknown non-Ollama errors as 500 sanitized message', () => {
      const result = classifyProviderError(new Error('Internal raw proprietary stacktrace sk-secret'))
      expect(result.status).toBe(500)
      expect(result.error).toBe('An unexpected error occurred during code review generation.')
      expect(result.error).not.toContain('sk-secret')
    })
  })
})
