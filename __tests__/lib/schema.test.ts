import { reviewSchema } from '@/lib/schema'

describe('reviewSchema', () => {
  it('accepts a valid complete review object', () => {
    const valid = {
      summary: 'Looks OK',
      qualityScore: 7.5,
      bugs: [{ line: 'line 12', description: 'Off-by-one', severity: 'high' }],
      security: [{ description: 'SQL injection', severity: 'high' }],
      suggestions: ['Use a Map instead of nested loops'],
      positives: ['Good variable names'],
    }
    expect(() => reviewSchema.parse(valid)).not.toThrow()
  })

  it('rejects qualityScore outside 0–10', () => {
    const invalid = {
      summary: 'x',
      qualityScore: 11,
      bugs: [],
      security: [],
      suggestions: [],
      positives: [],
    }
    expect(() => reviewSchema.parse(invalid)).toThrow()
  })

  it('rejects invalid severity', () => {
    const invalid = {
      summary: 'x',
      qualityScore: 5,
      bugs: [{ line: '1', description: 'x', severity: 'critical' }],
      security: [],
      suggestions: [],
      positives: [],
    }
    expect(() => reviewSchema.parse(invalid)).toThrow()
  })
})
