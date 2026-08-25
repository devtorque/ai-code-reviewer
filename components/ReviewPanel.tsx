'use client'

import { calculateQualityScore, type ReviewDimensions } from '@/lib/schema'
import { ScoreGauge } from './ScoreGauge'
import { IssueCard } from './IssueCard'
import { SkeletonReview } from './SkeletonReview'

export type PartialReview = Partial<{
  summary: string
  dimensions: Partial<ReviewDimensions>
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

function formatMarkdown(review: PartialReview): string {
  const score = review.dimensions ? calculateQualityScore(review.dimensions) : 0
  const dims = review.dimensions || {}

  const lines: string[] = [
    '# Code Review',
    '',
    `**Overall Quality Score:** ${score}/10`,
    '',
    '### Dimension Ratings',
    `- **Security (30%):** ${dims.security ?? 'N/A'}/10`,
    `- **Correctness (30%):** ${dims.correctness ?? 'N/A'}/10`,
    `- **Maintainability (20%):** ${dims.maintainability ?? 'N/A'}/10`,
    `- **Performance (10%):** ${dims.performance ?? 'N/A'}/10`,
    `- **Robustness (10%):** ${dims.robustness ?? 'N/A'}/10`,
    '',
    '## Summary',
    review.summary || '',
    '',
    '## Bugs',
    ...(review.bugs || []).map(b => `- **[${(b.severity || 'low').toUpperCase()}]** \`${b.line || 'general'}\`: ${b.description}`),
    '',
    '## Security Issues',
    ...(review.security || []).map(s => `- **[${(s.severity || 'low').toUpperCase()}]** ${s.description}`),
    '',
    '## Suggestions',
    ...(review.suggestions || []).filter(Boolean).map(s => `- ${s}`),
    '',
    '## Positives',
    ...(review.positives || []).filter(Boolean).map(p => `- ✓ ${p}`),
    '',
    '---',
    '_Automated review of submitted snippet (reviewScope: snippet)._',
  ]
  return lines.join('\n')
}

export function ReviewPanel({ review, isLoading, error }: ReviewPanelProps) {
  if (error) {
    let displayMessage = error.message
    try {
      const parsed = JSON.parse(error.message)
      if (parsed && typeof parsed.error === 'string') {
        displayMessage = parsed.error
      }
    } catch {}

    return (
      <div className="rounded-lg border border-red-700/80 bg-red-950/30 p-4 text-red-300 text-sm space-y-1.5">
        <div className="flex items-center gap-1.5 font-semibold text-red-400">
          <span>⚠️ Review Failed</span>
        </div>
        <p className="leading-relaxed whitespace-pre-wrap">{displayMessage}</p>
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
        <span>AI is analyzing snippet</span>
        <ThinkingDots />
      </div>
    )
  }

  const hasAllDimensions =
    review?.dimensions?.security !== undefined &&
    review?.dimensions?.correctness !== undefined &&
    review?.dimensions?.maintainability !== undefined &&
    review?.dimensions?.performance !== undefined &&
    review?.dimensions?.robustness !== undefined

  const calculatedScore = hasAllDimensions && review?.dimensions
    ? calculateQualityScore(review.dimensions)
    : undefined

  return (
    <div className="space-y-6 pb-4">
      {calculatedScore !== undefined ? (
        <div className="space-y-4">
          <ScoreGauge score={calculatedScore} />

          {/* 5-Dimension Ratings Breakdown */}
          {review?.dimensions && (
            <div className="bg-gray-800/50 border border-gray-800 rounded-lg p-3 space-y-2 text-xs">
              <h4 className="font-semibold text-gray-400 uppercase tracking-wider text-[11px]">
                Dimension Ratings (Weighted 0–10)
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-gray-300">
                <div className="bg-gray-900/60 p-2 rounded border border-gray-800">
                  <span className="text-gray-400 block">Security (30%)</span>
                  <span className="font-mono font-semibold text-sm text-gray-100">
                    {review.dimensions.security ?? '—'}/10
                  </span>
                </div>
                <div className="bg-gray-900/60 p-2 rounded border border-gray-800">
                  <span className="text-gray-400 block">Correctness (30%)</span>
                  <span className="font-mono font-semibold text-sm text-gray-100">
                    {review.dimensions.correctness ?? '—'}/10
                  </span>
                </div>
                <div className="bg-gray-900/60 p-2 rounded border border-gray-800">
                  <span className="text-gray-400 block">Maintainability (20%)</span>
                  <span className="font-mono font-semibold text-sm text-gray-100">
                    {review.dimensions.maintainability ?? '—'}/10
                  </span>
                </div>
                <div className="bg-gray-900/60 p-2 rounded border border-gray-800">
                  <span className="text-gray-400 block">Performance (10%)</span>
                  <span className="font-mono font-semibold text-sm text-gray-100">
                    {review.dimensions.performance ?? '—'}/10
                  </span>
                </div>
                <div className="bg-gray-900/60 p-2 rounded border border-gray-800 col-span-2 sm:col-span-1">
                  <span className="text-gray-400 block">Robustness (10%)</span>
                  <span className="font-mono font-semibold text-sm text-gray-100">
                    {review.dimensions.robustness ?? '—'}/10
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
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

      <div className="pt-2 border-t border-gray-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-gray-500">
        <span>Automated static review · Scope: snippet context</span>
        {!isLoading && review && (
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(formatMarkdown(review))}
            className="px-3 py-1.5 bg-gray-800 text-gray-200 border border-gray-700 rounded hover:bg-gray-700 transition-colors text-xs font-medium"
          >
            Copy Report
          </button>
        )}
      </div>
    </div>
  )
}
