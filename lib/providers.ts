import type { streamObject } from 'ai'
import { anthropic, createAnthropic } from '@ai-sdk/anthropic'
import { openai, createOpenAI } from '@ai-sdk/openai'
import { createOllama } from 'ollama-ai-provider'

export const DEFAULT_MODEL_IDS = {
  claude: 'claude-sonnet-4-6',
  gpt4o: 'gpt-4o',
  ollama: 'codellama',
} as const

export type Model = keyof typeof DEFAULT_MODEL_IDS
export type StreamObjectModel = Parameters<typeof streamObject>[0]['model']

export class MissingApiKeyError extends Error {
  constructor(provider: Model) {
    super(`API key is required for provider: ${provider}`)
    this.name = 'MissingApiKeyError'
  }
}

/**
 * Returns the configured model ID for a given provider, allowing environment overrides.
 */
export function getModelId(provider: Model): string {
  if (provider === 'claude') {
    return process.env.ANTHROPIC_MODEL || DEFAULT_MODEL_IDS.claude
  }
  if (provider === 'gpt4o') {
    return process.env.OPENAI_MODEL || DEFAULT_MODEL_IDS.gpt4o
  }
  if (provider === 'ollama') {
    return process.env.OLLAMA_MODEL || DEFAULT_MODEL_IDS.ollama
  }
  throw new Error(`Unsupported provider: ${provider}`)
}

/**
 * Factory function creating an AI SDK model instance for the requested provider.
 * Supports ephemeral client-provided API keys or server-side environment keys.
 */
export function getReviewModel(provider: Model, apiKey?: string): StreamObjectModel {
  const modelId = getModelId(provider)

  if (provider === 'claude') {
    const key = apiKey || process.env.ANTHROPIC_API_KEY
    if (!key) {
      throw new MissingApiKeyError('claude')
    }
    if (apiKey) {
      const customAnthropic = createAnthropic({ apiKey })
      return customAnthropic(modelId)
    }
    return anthropic(modelId)
  }

  if (provider === 'gpt4o') {
    const key = apiKey || process.env.OPENAI_API_KEY
    if (!key) {
      throw new MissingApiKeyError('gpt4o')
    }
    if (apiKey) {
      const customOpenAI = createOpenAI({ apiKey })
      return customOpenAI(modelId)
    }
    return openai(modelId)
  }

  if (provider === 'ollama') {
    const baseURL = process.env.OLLAMA_BASE_URL ?? 'http://127.0.0.1:11434/api'
    const ollamaProvider = createOllama({ baseURL })
    return ollamaProvider(modelId) as unknown as StreamObjectModel
  }

  throw new Error(`Unsupported provider: ${provider}`)
}

export interface ClassifiedError {
  error: string
  status: number
}

/**
 * Recursively extracts error message and nested causes.
 */
function extractFullErrorMessage(err: unknown): string {
  const parts: string[] = []
  if (err instanceof Error) {
    parts.push(err.message)
    if (err.stack) parts.push(err.stack)
    if ('cause' in err && err.cause) {
      parts.push(extractFullErrorMessage(err.cause))
    }
  } else if (typeof err === 'object' && err !== null) {
    try {
      parts.push(JSON.stringify(err))
    } catch {
      parts.push(String(err))
    }
  } else {
    parts.push(String(err))
  }
  return parts.join(' ')
}

/**
 * Defensively classifies unknown provider/runtime errors into safe, sanitized user-facing responses.
 * Provides detailed, actionable instructions for Ollama local connection & model errors.
 */
export function classifyProviderError(err: unknown, provider?: Model): ClassifiedError {
  if (err instanceof MissingApiKeyError) {
    return {
      error: 'API key required. Please enter your API key in the Bring Your Own Key (BYOK) field.',
      status: 401,
    }
  }

  // Extract structured status code if available
  const maybeErrorObj =
    typeof err === 'object' && err !== null
      ? (err as Record<string, unknown>)
      : {}
  const responseObj =
    typeof maybeErrorObj.response === 'object' && maybeErrorObj.response !== null
      ? (maybeErrorObj.response as Record<string, unknown>)
      : undefined
  const causeObj =
    typeof maybeErrorObj.cause === 'object' && maybeErrorObj.cause !== null
      ? (maybeErrorObj.cause as Record<string, unknown>)
      : undefined

  const statusCode =
    (typeof maybeErrorObj.status === 'number' ? maybeErrorObj.status : undefined) ||
    (typeof maybeErrorObj.statusCode === 'number' ? maybeErrorObj.statusCode : undefined) ||
    (typeof responseObj?.status === 'number' ? responseObj.status : undefined) ||
    (typeof causeObj?.status === 'number' ? causeObj.status : undefined)

  const fullMessage = extractFullErrorMessage(err)
  const lowerMessage = fullMessage.toLowerCase()

  // Status code-based classification
  if (statusCode === 401 || statusCode === 403) {
    return {
      error: 'Authentication failed with AI provider. Please verify your API key is active and correct.',
      status: 401,
    }
  }

  if (statusCode === 429) {
    return {
      error: 'AI provider rate limit or quota exceeded. Please try again later or verify account credits.',
      status: 429,
    }
  }

  if (statusCode === 408 || statusCode === 504 || lowerMessage.includes('timeout') || lowerMessage.includes('timed out')) {
    return {
      error: 'Review generation timed out after 30 seconds.',
      status: 504,
    }
  }

  // Ollama-specific diagnostic classification
  const isOllamaContext =
    provider === 'ollama' ||
    lowerMessage.includes('ollama') ||
    lowerMessage.includes('11434') ||
    lowerMessage.includes('econnrefused') ||
    lowerMessage.includes('fetch failed')

  if (isOllamaContext) {
    const rawBaseUrl = process.env.OLLAMA_BASE_URL ?? 'http://127.0.0.1:11434'
    const displayBaseUrl = rawBaseUrl.replace(/\/api\/?$/, '')
    const modelId = getModelId('ollama')

    // Case 1: Model not found / not downloaded
    if (lowerMessage.includes('not found') || lowerMessage.includes('pull')) {
      return {
        error: `Ollama model '${modelId}' is not downloaded. Run 'ollama pull ${modelId}' in your terminal to install it.`,
        status: 502,
      }
    }

    // Case 2: Server offline / connection refused
    if (
      lowerMessage.includes('econnrefused') ||
      lowerMessage.includes('fetch failed') ||
      lowerMessage.includes('failed to fetch') ||
      lowerMessage.includes('enotfound') ||
      lowerMessage.includes('connect')
    ) {
      return {
        error: `Cannot connect to Ollama at ${displayBaseUrl}. Please ensure the Ollama daemon is running (run 'ollama serve' in your terminal).`,
        status: 502,
      }
    }

    // Case 3: Out of memory / context exceeded
    if (lowerMessage.includes('memory') || lowerMessage.includes('context')) {
      return {
        error: `Ollama ran out of memory while analyzing this snippet. Try running a smaller model (e.g. 'qwen2.5-coder:1.5b') or reducing context.`,
        status: 502,
      }
    }

    // Case 4: General Ollama fallback
    return {
      error: `Ollama review failed. Please verify that Ollama is running ('ollama serve') and model '${modelId}' is installed ('ollama pull ${modelId}').`,
      status: 502,
    }
  }

  return {
    error: 'An unexpected error occurred during code review generation.',
    status: 500,
  }
}
