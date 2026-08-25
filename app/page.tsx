'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { experimental_useObject as useObject } from '@ai-sdk/react'
import { reviewSchema } from '@/lib/schema'
import { CodeInput } from '@/components/CodeInput'
import { ReviewPanel, type PartialReview } from '@/components/ReviewPanel'

function ReviewerContent() {
  const { object, isLoading, error, submit } = useObject({
    api: '/api/review',
    schema: reviewSchema,
  })

  return (
    <main className="flex-1 min-h-0 flex flex-col md:flex-row">
      <section className="flex flex-col flex-1 min-h-0 md:border-r border-gray-800 p-4">
        <CodeInput
          onSubmit={(code, language, model, allowSecrets, apiKey) =>
            submit({ code, language, model, allowSecrets, apiKey })
          }
          isLoading={isLoading}
        />
      </section>
      <section className="flex-1 min-h-0 overflow-y-auto p-4">
        <ReviewPanel
          review={object as PartialReview | undefined}
          isLoading={isLoading}
          error={error}
        />
      </section>
    </main>
  )
}

export default function Page() {
  const [resetKey, setResetKey] = useState(0)

  return (
    <div className="flex flex-col h-screen">
      <header className="shrink-0 border-b border-gray-800 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Image src="/image.png" alt="AI Code Reviewer" width={28} height={28} className="rounded" />
          <h1 className="text-lg font-semibold text-gray-100">AI Code Reviewer</h1>
          <span className="text-[10px] uppercase font-mono tracking-wider font-semibold bg-blue-900/60 border border-blue-700/60 text-blue-300 px-2 py-0.5 rounded-full">
            BYOK
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setResetKey(k => k + 1)}
            title="Clear and start a new review"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-400 border border-gray-700 rounded hover:bg-gray-800 hover:text-gray-200 transition-colors"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
              <path d="M21 3v5h-5" />
              <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
              <path d="M3 21v-5h5" />
            </svg>
            New Review
          </button>
          <span className="text-xs text-gray-500">Powered by Claude · GPT-4o · Ollama</span>
        </div>
      </header>

      <ReviewerContent key={resetKey} />

      <footer className="shrink-0 border-t border-gray-800 px-6 py-2 flex items-center justify-between">
        <span className="text-xs text-gray-500">
          Evaluates submitted code in snippet context. See{' '}
          <Link href="/privacy" className="underline hover:text-gray-400">
            Privacy & Security
          </Link>
        </span>
        <span className="text-xs text-gray-600">
          Built with{' '}
          <a
            href="https://sdk.vercel.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-500 hover:text-gray-400 underline"
          >
            Vercel AI SDK
          </a>
        </span>
      </footer>
    </div>
  )
}
