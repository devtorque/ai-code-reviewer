'use client'

import { useMemo, useRef, useState } from 'react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { EXAMPLE_SNIPPET, EXAMPLE_LANGUAGE } from '@/lib/examples'
import { scanForSecrets } from '@/lib/secrets'
import { SUPPORTED_LANGUAGES } from '@/lib/schema'

type Model = 'claude' | 'gpt4o' | 'ollama'

const MODEL_LABELS: Record<Model, string> = {
  claude: 'Claude Sonnet',
  gpt4o: 'GPT-4o',
  ollama: 'Ollama (local)',
}

const PROVIDER_INFO: Record<Model, { name: string; keyPrefix: string; keyUrl: string }> = {
  claude: {
    name: 'Anthropic',
    keyPrefix: 'sk-ant-...',
    keyUrl: 'https://console.anthropic.com/settings/keys',
  },
  gpt4o: {
    name: 'OpenAI',
    keyPrefix: 'sk-...',
    keyUrl: 'https://platform.openai.com/api-keys',
  },
  ollama: {
    name: 'Ollama',
    keyPrefix: '',
    keyUrl: 'https://ollama.com',
  },
}

interface CodeInputProps {
  onSubmit: (
    code: string,
    language: string,
    model: string,
    allowSecrets?: boolean,
    apiKey?: string
  ) => void
  isLoading: boolean
}

const SHARED_TEXT_STYLE: React.CSSProperties = {
  fontFamily: "'Fira Code', 'Cascadia Code', Consolas, Monaco, monospace",
  fontSize: '13px',
  lineHeight: '1.6',
  padding: '12px',
  tabSize: 2,
  whiteSpace: 'pre',
  wordBreak: 'normal',
  wordWrap: 'normal',
}

const MAX_CHAR_LIMIT = 10_000

export function CodeInput({ onSubmit, isLoading }: CodeInputProps) {
  const [code, setCode] = useState('')
  const [language, setLanguage] = useState('javascript')
  const [model, setModel] = useState<Model>('claude')
  const [allowSecrets, setAllowSecrets] = useState(false)
  // Store separate in-memory keys per provider to ensure strict key isolation
  const [apiKeys, setApiKeys] = useState<{ claude: string; gpt4o: string }>({
    claude: '',
    gpt4o: '',
  })
  const [showKeyText, setShowKeyText] = useState(false)
  const [keyError, setKeyError] = useState(false)
  const highlighterRef = useRef<HTMLDivElement>(null)
  const keyInputRef = useRef<HTMLInputElement>(null)

  const currentApiKey = model !== 'ollama' ? apiKeys[model] : ''
  const secretScan = useMemo(() => scanForSecrets(code), [code])
  const isOverCharLimit = code.length > MAX_CHAR_LIMIT
  const hasUnconfirmedSecrets = secretScan.hasSecrets && !allowSecrets
  const needsApiKey = model !== 'ollama' && !currentApiKey.trim()

  // Ollama is enabled if explicitly opted in or in local development
  const isOllamaEnabled =
    process.env.NEXT_PUBLIC_ENABLE_OLLAMA === 'true' ||
    process.env.NODE_ENV !== 'production' ||
    (typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))

  const availableModels: Model[] = isOllamaEnabled
    ? ['claude', 'gpt4o', 'ollama']
    : ['claude', 'gpt4o']

  const syncScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (highlighterRef.current) {
      highlighterRef.current.scrollTop = e.currentTarget.scrollTop
      highlighterRef.current.scrollLeft = e.currentTarget.scrollLeft
    }
  }

  const handleLoadExample = () => {
    setCode(EXAMPLE_SNIPPET)
    setLanguage(EXAMPLE_LANGUAGE)
    setAllowSecrets(false)
  }

  const handleApiKeyChange = (val: string) => {
    if (model !== 'ollama') {
      setApiKeys(prev => ({ ...prev, [model]: val }))
      if (val.trim()) {
        setKeyError(false)
      }
    }
  }

  const handleFormSubmit = () => {
    if (needsApiKey) {
      setKeyError(true)
      keyInputRef.current?.focus()
      return
    }

    onSubmit(
      code,
      language,
      model,
      allowSecrets,
      currentApiKey.trim() || undefined
    )
  }

  const isSubmitDisabled =
    isLoading ||
    !code.trim() ||
    isOverCharLimit ||
    hasUnconfirmedSecrets

  return (
    <div className="flex flex-col h-full gap-3">
      {/* Top Controls Bar */}
      <div className="flex items-center gap-2 flex-wrap justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={language}
            onChange={e => setLanguage(e.target.value)}
            aria-label="Language"
            className="bg-gray-800 border border-gray-700 text-gray-200 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {SUPPORTED_LANGUAGES.map(l => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <div className="flex rounded border border-gray-700 overflow-hidden text-sm">
            {availableModels.map(m => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setModel(m)
                  setKeyError(false)
                }}
                title={m === 'ollama' ? 'Requires a running local Ollama server on localhost:11434' : undefined}
                className={`px-3 py-1.5 transition-colors ${
                  model === m
                    ? 'bg-blue-600 text-white font-medium'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}
              >
                {MODEL_LABELS[m]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleLoadExample}
            className="px-3 py-1.5 text-sm bg-gray-700 text-gray-300 rounded hover:bg-gray-600 transition-colors"
          >
            Load Example
          </button>
        </div>
      </div>

      {/* Prominent BYOK (Bring Your Own Key) Panel */}
      {model !== 'ollama' ? (
        <div
          className={`rounded-lg border p-3 text-xs transition-colors ${
            keyError
              ? 'border-red-500/80 bg-red-950/30 ring-1 ring-red-500'
              : 'border-blue-500/30 bg-blue-950/20'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5 flex-wrap gap-2">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-gray-200 flex items-center gap-1">
                🔑 {PROVIDER_INFO[model].name} API Key
              </span>
              <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1 bg-emerald-950/50 border border-emerald-800/40 px-1.5 py-0.5 rounded">
                🔒 In-Memory Only
              </span>
            </div>
            <a
              href={PROVIDER_INFO[model].keyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-blue-400 hover:text-blue-300 underline inline-flex items-center gap-0.5"
            >
              Get {PROVIDER_INFO[model].name} Key ↗
            </a>
          </div>

          <div className="relative flex items-center">
            <input
              ref={keyInputRef}
              type={showKeyText ? 'text' : 'password'}
              value={currentApiKey}
              onChange={e => handleApiKeyChange(e.target.value)}
              placeholder={`Enter your ${PROVIDER_INFO[model].name} key (${PROVIDER_INFO[model].keyPrefix})`}
              className="w-full bg-gray-900 border border-gray-700 rounded px-2.5 py-1.5 pr-20 text-gray-200 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
            />
            <div className="absolute right-1.5 flex items-center gap-1">
              {currentApiKey && (
                <button
                  type="button"
                  onClick={() => handleApiKeyChange('')}
                  className="text-gray-500 hover:text-gray-300 text-[11px] px-1"
                  title="Clear key"
                >
                  ✕
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowKeyText(s => !s)}
                className="text-gray-400 hover:text-gray-200 text-[11px] px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700"
              >
                {showKeyText ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {keyError && (
            <p className="text-red-400 text-[11px] mt-1.5 flex items-center gap-1">
              ⚠️ Please enter your {PROVIDER_INFO[model].name} API key to start the review.
            </p>
          )}

          <p className="text-gray-400 text-[11px] mt-1.5 leading-tight">
            Your key is held exclusively in volatile browser memory for this session and streamed over TLS. It is never logged or saved to any database or local storage.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-gray-800 bg-gray-900/60 p-2.5 text-xs text-gray-400 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            💻 <strong>Local Ollama Server</strong> · Runs locally on your machine.
          </span>
          <span className="text-emerald-400 font-mono text-[11px]">No API key needed</span>
        </div>
      )}

      {/* Secret Warning Banner */}
      {secretScan.hasSecrets && (
        <div className="rounded border border-amber-600/70 bg-amber-950/30 p-3 text-xs text-amber-200 space-y-2">
          <div className="flex items-start gap-2">
            <span className="text-amber-400 font-bold shrink-0">⚠️ Warning:</span>
            <div className="space-y-1">
              <p>
                Potential sensitive credential detected (
                <span className="font-semibold">{secretScan.categories.join(', ')}</span>).
                Credentials should be rotated immediately, not merely redacted.
              </p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-amber-300 cursor-pointer pt-1 font-medium">
            <input
              type="checkbox"
              checked={allowSecrets}
              onChange={e => setAllowSecrets(e.target.checked)}
              className="rounded border-amber-600 bg-gray-900 text-blue-600 focus:ring-0"
            />
            <span>I understand this snippet may contain secrets and confirm submission</span>
          </label>
        </div>
      )}

      {/* Code Editor */}
      <div className="relative flex-1 min-h-0 rounded-lg border border-gray-700 overflow-hidden bg-gray-900">
        <div
          ref={highlighterRef}
          className="absolute inset-0 overflow-hidden pointer-events-none"
        >
          <SyntaxHighlighter
            language={language}
            style={vscDarkPlus}
            customStyle={{
              ...SHARED_TEXT_STYLE,
              margin: 0,
              background: 'transparent',
              minHeight: '100%',
              minWidth: '100%',
              display: 'inline-block',
              boxSizing: 'border-box',
            }}
            codeTagProps={{
              style: {
                fontFamily: 'inherit',
                fontSize: 'inherit',
                lineHeight: 'inherit',
              },
            }}
          >
            {code ? `${code}\n` : ' '}
          </SyntaxHighlighter>
        </div>

        <textarea
          value={code}
          onChange={e => setCode(e.target.value)}
          onScroll={syncScroll}
          placeholder="Paste your code here…"
          spellCheck={false}
          className="absolute inset-0 w-full h-full bg-transparent text-transparent caret-white resize-none outline-none overflow-auto z-10 font-mono"
          style={{
            ...SHARED_TEXT_STYLE,
            boxSizing: 'border-box',
          }}
        />
      </div>

      {/* Bottom Bar: Character Count & Submit Button */}
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs">
          <span
            className={
              isOverCharLimit
                ? 'text-red-400 font-semibold'
                : code.length > 8000
                ? 'text-amber-400'
                : 'text-gray-500'
            }
          >
            {code.length.toLocaleString()} / {MAX_CHAR_LIMIT.toLocaleString()} characters
          </span>
          {isOverCharLimit && (
            <span className="text-red-400 ml-2">(Exceeds 10,000 limit)</span>
          )}
        </div>

        <button
          type="button"
          onClick={handleFormSubmit}
          disabled={isSubmitDisabled}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors font-medium text-sm"
        >
          {isLoading ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Reviewing…
            </>
          ) : (
            'Review Code'
          )}
        </button>
      </div>
    </div>
  )
}
