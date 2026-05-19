import { z } from 'zod'

export const reviewSchema = z.object({
  summary: z.string(),
  qualityScore: z.number().min(0).max(10),
  bugs: z.array(z.object({
    line: z.string(),
    description: z.string(),
    severity: z.enum(['low', 'medium', 'high']),
  })),
  security: z.array(z.object({
    description: z.string(),
    severity: z.enum(['low', 'medium', 'high']),
  })),
  suggestions: z.array(z.string()),
  positives: z.array(z.string()),
})

export type ReviewResult = z.infer<typeof reviewSchema>
