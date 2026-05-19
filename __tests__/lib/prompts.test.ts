import { SYSTEM_PROMPT } from '@/lib/prompts'

describe('SYSTEM_PROMPT', () => {
  it('is a non-empty string', () => {
    expect(typeof SYSTEM_PROMPT).toBe('string')
    expect(SYSTEM_PROMPT.length).toBeGreaterThan(50)
  })

  it('mentions severity and line references', () => {
    expect(SYSTEM_PROMPT.toLowerCase()).toContain('severity')
    expect(SYSTEM_PROMPT.toLowerCase()).toContain('line')
  })
})
