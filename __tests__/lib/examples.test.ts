import { EXAMPLE_SNIPPET, EXAMPLE_LANGUAGE } from '@/lib/examples'

describe('EXAMPLE_SNIPPET', () => {
  it('is a non-empty string', () => {
    expect(typeof EXAMPLE_SNIPPET).toBe('string')
    expect(EXAMPLE_SNIPPET.length).toBeGreaterThan(50)
  })

  it('contains the three deliberate flaws', () => {
    expect(EXAMPLE_SNIPPET).toContain('SELECT')
    expect(EXAMPLE_SNIPPET).toContain('<=')
    expect(EXAMPLE_SNIPPET).toContain('for')
  })

  it('has EXAMPLE_LANGUAGE set to javascript', () => {
    expect(EXAMPLE_LANGUAGE).toBe('javascript')
  })
})
