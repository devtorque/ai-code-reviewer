import { streamObject } from 'ai'
import { anthropic } from '@ai-sdk/anthropic'
import { openai } from '@ai-sdk/openai'
import { createOllama } from 'ollama-ai-provider'
import { NextRequest } from 'next/server'
import { reviewSchema } from '@/lib/schema'
import { SYSTEM_PROMPT } from '@/lib/prompts'

export async function POST(req: NextRequest) {
  try {
    const { code, language, model } = await req.json()

    if (!code || code.trim() === '') {
      return Response.json({ error: 'Code cannot be empty' }, { status: 400 })
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let aiModel: any

    if (model === 'claude') {
      if (!process.env.ANTHROPIC_API_KEY) {
        return Response.json({ error: 'ANTHROPIC_API_KEY is not set' }, { status: 500 })
      }
      aiModel = anthropic('claude-sonnet-4-6')
    } else if (model === 'gpt4o') {
      if (!process.env.OPENAI_API_KEY) {
        return Response.json({ error: 'OPENAI_API_KEY is not set' }, { status: 500 })
      }
      aiModel = openai('gpt-4o')
    } else if (model === 'ollama') {
      const ollamaProvider = createOllama({
        baseURL: process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434/api',
      })
      aiModel = ollamaProvider(process.env.OLLAMA_MODEL ?? 'codellama')
    } else {
      return Response.json({ error: `Unknown model: ${model}` }, { status: 400 })
    }

    const result = streamObject({
      model: aiModel,
      schema: reviewSchema,
      system: SYSTEM_PROMPT,
      prompt: `Review this ${language} code:\n\n\`\`\`${language}\n${code}\n\`\`\``,
    })

    return result.toTextStreamResponse()
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected error'
    const isOllamaDown = message.includes('ECONNREFUSED') || message.includes('fetch failed')
    const friendly = isOllamaDown
      ? `Cannot reach Ollama at ${process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434'}. Is Ollama running?`
      : message
    return Response.json({ error: friendly }, { status: 500 })
  }
}
