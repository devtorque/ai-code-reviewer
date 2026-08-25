import {
  reviewSchema,
  reviewRequestSchema,
  calculateQualityScore,
} from '@/lib/schema'

describe('reviewRequestSchema', () => {
  it('accepts valid request', () => {
    const valid = {
      code: 'function add(a, b) { return a + b }',
      language: 'javascript',
      model: 'claude',
      allowSecrets: false,
      apiKey: 'test-key',
    }
    expect(() => reviewRequestSchema.parse(valid)).not.toThrow()
  })

  it('rejects empty code', () => {
    expect(() =>
      reviewRequestSchema.parse({
        code: '',
        language: 'javascript',
        model: 'claude',
      })
    ).toThrow()
  })

  it('rejects code exceeding 10,000 characters', () => {
    const hugeCode = 'a'.repeat(10_001)
    expect(() =>
      reviewRequestSchema.parse({
        code: hugeCode,
        language: 'javascript',
        model: 'claude',
      })
    ).toThrow()
  })

  it('accepts code exactly 10,000 characters', () => {
    const maxCode = 'a'.repeat(10_000)
    expect(() =>
      reviewRequestSchema.parse({
        code: maxCode,
        language: 'javascript',
        model: 'claude',
      })
    ).not.toThrow()
  })

  it('rejects unsupported language', () => {
    expect(() =>
      reviewRequestSchema.parse({
        code: 'echo "hello"',
        language: 'bash',
        model: 'claude',
      })
    ).toThrow()
  })

  it('rejects unsupported model', () => {
    expect(() =>
      reviewRequestSchema.parse({
        code: 'let x = 1',
        language: 'javascript',
        model: 'unsupported-model',
      })
    ).toThrow()
  })

  it('rejects apiKey exceeding 300 characters', () => {
    expect(() =>
      reviewRequestSchema.parse({
        code: 'let x = 1',
        language: 'javascript',
        model: 'claude',
        apiKey: 'k'.repeat(301),
      })
    ).toThrow()
  })
})

describe('reviewSchema', () => {
  const validCompleteReview = {
    summary: 'Clean implementation',
    dimensions: {
      security: 9,
      correctness: 8.5,
      maintainability: 8,
      performance: 7,
      robustness: 8,
    },
    bugs: [{ line: 'line 12', description: 'Off-by-one', severity: 'high' as const }],
    security: [{ description: 'Potential injection', severity: 'medium' as const }],
    suggestions: ['Use Set for lookup'],
    positives: ['Good naming'],
  }

  it('accepts a valid complete review object with dimensions', () => {
    expect(() => reviewSchema.parse(validCompleteReview)).not.toThrow()
  })

  it('rejects dimension score outside 0–10', () => {
    const invalid = {
      ...validCompleteReview,
      dimensions: {
        ...validCompleteReview.dimensions,
        security: 11,
      },
    }
    expect(() => reviewSchema.parse(invalid)).toThrow()
  })

  it('rejects negative dimension score', () => {
    const invalid = {
      ...validCompleteReview,
      dimensions: {
        ...validCompleteReview.dimensions,
        correctness: -1,
      },
    }
    expect(() => reviewSchema.parse(invalid)).toThrow()
  })

  it('rejects invalid severity', () => {
    const invalid = {
      ...validCompleteReview,
      bugs: [{ line: '1', description: 'x', severity: 'critical' }],
    }
    expect(() => reviewSchema.parse(invalid)).toThrow()
  })
})

describe('calculateQualityScore', () => {
  it('calculates weighted score accurately', () => {
    // security(10)*0.3 + correctness(10)*0.3 + maintainability(10)*0.2 + performance(10)*0.1 + robustness(10)*0.1 = 10.0
    expect(
      calculateQualityScore({
        security: 10,
        correctness: 10,
        maintainability: 10,
        performance: 10,
        robustness: 10,
      })
    ).toBe(10)

    // security(8)*0.3 (2.4) + correctness(7)*0.3 (2.1) + maintainability(8)*0.2 (1.6) + performance(6)*0.1 (0.6) + robustness(7)*0.1 (0.7) = 7.4
    expect(
      calculateQualityScore({
        security: 8,
        correctness: 7,
        maintainability: 8,
        performance: 6,
        robustness: 7,
      })
    ).toBe(7.4)
  })

  it('handles fractional inputs and rounds to 1 decimal place', () => {
    const score = calculateQualityScore({
      security: 7.333,
      correctness: 8.111,
      maintainability: 6.5,
      performance: 9.0,
      robustness: 8.0,
    })
    expect(score).toBe(7.6)
  })

  it('handles partial or missing dimensions gracefully defaulting to 0', () => {
    expect(
      calculateQualityScore({
        security: 10,
      })
    ).toBe(3) // 10 * 0.3 = 3.0
  })
})
