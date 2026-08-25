import { scanForSecrets } from '@/lib/secrets'

describe('lib/secrets', () => {
  it('detects AWS access keys with high confidence', () => {
    const code = 'const aws = new AWS.S3({ accessKeyId: "AKIAIOSFODNN7EXAMPLE" })'
    const result = scanForSecrets(code)
    expect(result.hasSecrets).toBe(true)
    expect(result.highConfidence).toBe(true)
    expect(result.categories).toContain('AWS Access Key ID')
  })

  it('detects OpenAI API keys with high confidence', () => {
    const code = 'const openaiKey = "sk-abcdef1234567890abcdef1234567890"'
    const result = scanForSecrets(code)
    expect(result.hasSecrets).toBe(true)
    expect(result.highConfidence).toBe(true)
    expect(result.categories).toContain('OpenAI API Key')
  })

  it('detects Anthropic API keys with high confidence and does not conflate with OpenAI keys', () => {
    const code = 'const antKey = "sk-ant-api03-abcdef1234567890abcdef1234567890-xyz"'
    const result = scanForSecrets(code)
    expect(result.hasSecrets).toBe(true)
    expect(result.highConfidence).toBe(true)
    expect(result.categories).toContain('Anthropic API Key')
    expect(result.categories).not.toContain('OpenAI API Key')
  })

  it('detects GitHub tokens with high confidence', () => {
    const code = 'const token = "ghp_1234567890abcdefghijklmnopqrstuvwxyz12"'
    const result = scanForSecrets(code)
    expect(result.hasSecrets).toBe(true)
    expect(result.highConfidence).toBe(true)
    expect(result.categories).toContain('GitHub Token')
  })

  it('detects Private Cryptographic Keys with high confidence', () => {
    const code = '-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA0...\n-----END RSA PRIVATE KEY-----'
    const result = scanForSecrets(code)
    expect(result.hasSecrets).toBe(true)
    expect(result.highConfidence).toBe(true)
    expect(result.categories).toContain('Private Cryptographic Key')
  })

  it('detects Database URIs containing embedded passwords', () => {
    const code = 'const db = "postgres://admin:SuperSecretP@ss123@db.prod.internal:5432/main"'
    const result = scanForSecrets(code)
    expect(result.hasSecrets).toBe(true)
    expect(result.highConfidence).toBe(true)
    expect(result.categories).toContain('Database Connection URI with Credentials')
  })

  it('detects JWT tokens', () => {
    const code = 'const jwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozGzT"'
    const result = scanForSecrets(code)
    expect(result.hasSecrets).toBe(true)
    expect(result.highConfidence).toBe(true)
    expect(result.categories).toContain('JSON Web Token (JWT)')
  })

  it('detects Bearer tokens', () => {
    const code = 'headers: { Authorization: "Bearer a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6" }'
    const result = scanForSecrets(code)
    expect(result.hasSecrets).toBe(true)
    expect(result.highConfidence).toBe(true)
    expect(result.categories).toContain('Bearer Authentication Token')
  })

  it('detects possible secret assignments without marking high confidence', () => {
    const code = 'const password = "mySecretPassword123!"'
    const result = scanForSecrets(code)
    expect(result.hasSecrets).toBe(true)
    expect(result.highConfidence).toBe(false)
    expect(result.categories).toContain('Hardcoded Password / Secret Assignment')
  })

  it('returns clean result for ordinary code without false positives', () => {
    const code = `
      function calculateStats(items) {
        const total = items.reduce((acc, item) => acc + item.value, 0)
        const average = total / items.length
        return { total, average }
      }
    `
    const result = scanForSecrets(code)
    expect(result.hasSecrets).toBe(false)
    expect(result.highConfidence).toBe(false)
    expect(result.categories).toHaveLength(0)
  })
})
