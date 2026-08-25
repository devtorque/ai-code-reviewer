export interface SecretScanResult {
  hasSecrets: boolean
  highConfidence: boolean
  categories: string[]
}

const HIGH_CONFIDENCE_PATTERNS: Array<{ category: string; regex: RegExp }> = [
  {
    category: 'AWS Access Key ID',
    regex: /\bAKIA[0-9A-Z]{16}\b/,
  },
  {
    category: 'Anthropic API Key',
    regex: /\bsk-ant-[a-zA-Z0-9-_]{20,}\b/,
  },
  {
    category: 'OpenAI API Key',
    regex: /\bsk-(?!ant-)[a-zA-Z0-9_-]{20,}\b/,
  },
  {
    category: 'GitHub Token',
    regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[a-zA-Z0-9]{36,}\b/,
  },
  {
    category: 'Private Cryptographic Key',
    regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
  },
  {
    category: 'Database Connection URI with Credentials',
    regex: /\b(?:postgres|postgresql|mysql|mongodb(?:\+srv)?):\/\/[a-zA-Z0-9_.-]+:[^@\s/]+@[a-zA-Z0-9_.-]+/,
  },
  {
    category: 'JSON Web Token (JWT)',
    regex: /\beyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{4,}\b/,
  },
  {
    category: 'Bearer Authentication Token',
    regex: /\bBearer\s+[a-zA-Z0-9\-._~+/]{20,}=*\b/i,
  },
]

const POSSIBLE_SECRET_PATTERNS: Array<{ category: string; regex: RegExp }> = [
  {
    category: 'Hardcoded Password / Secret Assignment',
    regex: /\b(?:password|passwd|secret|api_key|apikey|auth_token)\s*[:=]\s*["'][a-zA-Z0-9!@#$%^&*()_+=-]{8,}["']/i,
  },
]

/**
 * Scans code for sensitive credentials before transmitting to external AI models.
 * Returns categorization without returning or logging the matched secret values.
 */
export function scanForSecrets(code: string): SecretScanResult {
  if (!code || typeof code !== 'string') {
    return { hasSecrets: false, highConfidence: false, categories: [] }
  }

  const detectedCategories = new Set<string>()
  let highConfidence = false

  for (const { category, regex } of HIGH_CONFIDENCE_PATTERNS) {
    if (regex.test(code)) {
      detectedCategories.add(category)
      highConfidence = true
    }
  }

  for (const { category, regex } of POSSIBLE_SECRET_PATTERNS) {
    if (regex.test(code)) {
      detectedCategories.add(category)
    }
  }

  return {
    hasSecrets: detectedCategories.size > 0,
    highConfidence,
    categories: Array.from(detectedCategories),
  }
}
