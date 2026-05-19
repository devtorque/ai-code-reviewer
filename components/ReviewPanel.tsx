'use client'

import type { ReviewResult } from '@/lib/schema'
import { ScoreGauge } from './ScoreGauge'
import { IssueCard } from './IssueCard'
import { SkeletonReview } from './SkeletonReview'

type PartialReview = Partial<{
  summary: string
  qualityScore: number
  bugs: Array<Partial<{ line: string; description: string; severity: 'low' | 'medium' | 'high' }>>
  security: Array<Partial<{ description: string; severity: 'low' | 'medium' | 'high' }>>
  suggestions: Array<string | undefined>
  positives: Array<string | undefined>
}>

interface ReviewPanelProps {
  review: PartialReview | undefined
  isLoading: boolean
  error: Error | undefined
}

function ThinkingDots() {
  return (
    <span className="inline-flex gap-1 ml-1">
      {[0, 1, 2].map(i => (
        <span
          key={i}
          className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
          style={{ animationDelay: `${i * 150}ms` }}
        />
      ))}
    </span>
  )
}

function formatMarkdown(review: ReviewResult): string {
  const lines: string[] = [
    '# Code Review',
    '',
    `**Quality Score:** ${review.qualityScore}/10`,
    '',
    '## Summary',
    review.summary,
    '',
    '## Bugs',
    ...review.bugs.map(b => `- **[${b.severity.toUpperCase()}]** \`${b.line}\`: ${b.description}`),
    '',
    '## Security Issues',
    ...review.security.map(s => `- **[${s.severity.toUpperCase()}]** ${s.description}`),
    '',
    '## Suggestions',
    ...review.suggestions.map(s => `- ${s}`),
    '',
    '## Positives',
    ...review.positives.map(p => `- ✓ ${p}`),
  ]
  return lines.join('\n')
}

export function ReviewPanel({ review, isLoading, error }: ReviewPanelProps) {
  if (error) {
    return (
      <div className="rounded-lg border border-red-700 bg-red-900/20 p-4 text-red-400 text-sm">
        {error.message}
      </div>
    )
  }

  if (!review && !isLoading) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500 text-sm">
        Your review will appear here
      </div>
    )
  }

  if (!review && isLoading) {
    return (
      <div className="flex items-center gap-2 text-gray-400 text-sm">
        <span>AI is thinking</span>
        <ThinkingDots />
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-4">
      {review?.qualityScore !== undefined ? (
        <ScoreGauge score={review.qualityScore} />
      ) : (
        <SkeletonReview />
      )}

      {review?.summary && (
        <section>
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Summary</h3>
          <p className="text-gray-200 text-sm leading-relaxed">{review.summary}</p>
        </section>
      )}

      {review?.bugs && review.bugs.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">
            Bugs ({review.bugs.length})
          </h3>
          <div className="space-y-2">
            {review.bugs.map((bug, i) => (
              bug && (
                <IssueCard
                  key={i}
                  severity={bug.severity ?? 'low'}
                  description={bug.description ?? ''}
                  line={bug.line}
                />
              )
            ))}
          </div>
        </section>
      )}

      {review?.security && review.security.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">
            Security Issues ({review.security.length})
          </h3>
          <div className="space-y-2">
            {review.security.map((issue, i) => (
              issue && (
                <IssueCard
                  key={i}
                  severity={issue.severity ?? 'low'}
                  description={issue.description ?? ''}
                />
              )
            ))}
          </div>
        </section>
      )}

      {review?.suggestions && review.suggestions.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Suggestions</h3>
          <ul className="space-y-1.5">
            {review.suggestions.map((s, i) => (
              s && (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                  <span className="text-blue-400 mt-0.5 shrink-0">☐</span>
                  {s}
                </li>
              )
            ))}
          </ul>
        </section>
      )}

      {review?.positives && review.positives.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Positives</h3>
          <ul className="space-y-1.5">
            {review.positives.map((p, i) => (
              p && (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                  <span className="text-green-400 mt-0.5 shrink-0">✓</span>
                  {p}
                </li>
              )
            ))}
          </ul>
        </section>
      )}

      {!isLoading && review && (
        <button
          onClick={() => navigator.clipboard.writeText(formatMarkdown(review as ReviewResult))}
          className="px-4 py-2 bg-gray-700 text-gray-200 rounded hover:bg-gray-600 transition-colors text-sm font-medium"
        >
          Copy Report
        </button>
      )}
    </div>
  )
}
