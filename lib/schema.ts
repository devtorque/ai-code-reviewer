import { z } from 'zod'

export const SUPPORTED_LANGUAGES = [
  'javascript',
  'typescript',
  'python',
  'go',
  'rust',
  'java',
  'csharp',
  'ruby',
  'php',
] as const

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]

export const reviewRequestSchema = z.object({
  code: z
    .string()
    .min(1, 'Code cannot be empty')
    .max(10_000, 'Code exceeds 10,000 character limit'),
  language: z.enum(SUPPORTED_LANGUAGES),
  model: z.enum(['claude', 'gpt4o', 'ollama']),
  allowSecrets: z.boolean().optional(),
  apiKey: z.string().trim().min(1).max(300).optional(),
})

export type ReviewRequest = z.infer<typeof reviewRequestSchema>

export const reviewSchema = z.object({
  summary: z.string(),
  dimensions: z.object({
    security: z.number().min(0).max(10),
    correctness: z.number().min(0).max(10),
    maintainability: z.number().min(0).max(10),
    performance: z.number().min(0).max(10),
    robustness: z.number().min(0).max(10),
  }),
  bugs: z.array(
    z.object({
      line: z.string(),
      description: z.string(),
      severity: z.enum(['low', 'medium', 'high']),
    })
  ),
  security: z.array(
    z.object({
      description: z.string(),
      severity: z.enum(['low', 'medium', 'high']),
    })
  ),
  suggestions: z.array(z.string()),
  positives: z.array(z.string()),
})

export type ReviewDimensions = z.infer<typeof reviewSchema>['dimensions']
export type ReviewResult = z.infer<typeof reviewSchema>

/**
 * Calculates the overall 0-10 quality score deterministically from the 5 dimension scores:
 * - Security: 30%
 * - Correctness: 30%
 * - Maintainability: 20%
 * - Performance: 10%
 * - Robustness: 10%
 */
export function calculateQualityScore(dimensions: {
  security?: number
  correctness?: number
  maintainability?: number
  performance?: number
  robustness?: number
}): number {
  const s = dimensions.security ?? 0
  const c = dimensions.correctness ?? 0
  const m = dimensions.maintainability ?? 0
  const p = dimensions.performance ?? 0
  const r = dimensions.robustness ?? 0

  const weighted = s * 0.3 + c * 0.3 + m * 0.2 + p * 0.1 + r * 0.1
  return Math.round(weighted * 10) / 10
}
