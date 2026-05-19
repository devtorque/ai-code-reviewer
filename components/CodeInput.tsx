'use client'

import { useRef, useState } from 'react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { EXAMPLE_SNIPPET, EXAMPLE_LANGUAGE } from '@/lib/examples'

const LANGUAGES = [
  'javascript', 'typescript', 'python', 'go', 'rust',
  'java', 'csharp', 'ruby', 'php',
]

type Model = 'claude' | 'gpt4o' | 'ollama'

const MODEL_LABELS: Record<Model, string> = {
  claude: 'Claude Sonnet',
  gpt4o: 'GPT-4o',
  ollama: 'Ollama (local)',
}

interface CodeInputProps {
  onSubmit: (code: string, language: string, model: string) => void
  isLoading: boolean
}

const EDITOR_STYLE = {
  fontFamily: "'Fira Code', 'Cascadia Code', monospace",
  fontSize: '13px',
  lineHeight: '1.6',
  padding: '12px',
}

export function CodeInput({ onSubmit, isLoading }: CodeInputProps) {
  const [code, setCode] = useState('')
  const [language, setLanguage] = useState('javascript')
  const [model, setModel] = useState<Model>('claude')
  const highlighterRef = useRef<HTMLDivElement>(null)

  const syncScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (highlighterRef.current) {
      highlighterRef.current.scrollTop = e.currentTarget.scrollTop
    }
  }

  const handleLoadExample = () => {
    setCode(EXAMPLE_SNIPPET)
    setLanguage(EXAMPLE_LANGUAGE)
  }

  return (
    <div className="flex flex-col h-full gap-3">
      <div className="flex items-center gap-2 flex-wrap">
        <select
          value={language}
          onChange={e => setLanguage(e.target.value)}
          className="bg-gray-800 border border-gray-700 text-gray-200 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          {LANGUAGES.map(l => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>

        <div className="flex rounded border border-gray-700 overflow-hidden text-sm">
          {(Object.keys(MODEL_LABELS) as Model[]).map(m => (
            <button
              key={m}
              onClick={() => setModel(m)}
              title={m === 'ollama' ? 'Requires a running local Ollama server' : undefined}
              className={`px-3 py-1.5 transition-colors ${
                model === m
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >
              {MODEL_LABELS[m]}
            </button>
          ))}
        </div>

        <button
          onClick={handleLoadExample}
          className="px-3 py-1.5 text-sm bg-gray-700 text-gray-300 rounded hover:bg-gray-600 transition-colors"
        >
          Load Example
        </button>
      </div>

      <div
        className="relative flex-1 min-h-0 rounded-lg border border-gray-700 overflow-hidden bg-gray-900"
        style={EDITOR_STYLE}
      >
        <div
          ref={highlighterRef}
          className="absolute inset-0 overflow-hidden pointer-events-none"
        >
          <SyntaxHighlighter
            language={language}
            style={vscDarkPlus}
            customStyle={{
              margin: 0,
              background: 'transparent',
              height: '100%',
              overflow: 'hidden',
              ...EDITOR_STYLE,
            }}
          >
            {code || ' '}
          </SyntaxHighlighter>
        </div>

        <textarea
          value={code}
          onChange={e => setCode(e.target.value)}
          onScroll={syncScroll}
          placeholder="Paste your code here…"
          spellCheck={false}
          className="absolute inset-0 w-full h-full bg-transparent text-transparent caret-white resize-none outline-none"
          style={EDITOR_STYLE}
        />
      </div>

      <button
        onClick={() => onSubmit(code, language, model)}
        disabled={isLoading || !code.trim()}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors font-medium"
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
  )
}
