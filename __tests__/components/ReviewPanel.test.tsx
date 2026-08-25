import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ReviewPanel } from '@/components/ReviewPanel'
import type { ReviewResult } from '@/lib/schema'

const fullReview: ReviewResult = {
  summary: 'This code has several issues.',
  dimensions: {
    security: 4,
    correctness: 5,
    maintainability: 4,
    performance: 3,
    robustness: 4,
  },
  bugs: [{ line: 'line 9', description: 'Off-by-one error', severity: 'high' }],
  security: [{ description: 'SQL injection', severity: 'high' }],
  suggestions: ['Use parameterised queries'],
  positives: ['Clear function name'],
}

describe('ReviewPanel', () => {
  it('shows empty state when no review and not loading', () => {
    render(<ReviewPanel review={undefined} isLoading={false} error={undefined} />)
    expect(screen.getByText(/will appear here/i)).toBeInTheDocument()
  })

  it('shows thinking indicator while loading with no review yet', () => {
    render(<ReviewPanel review={undefined} isLoading={true} error={undefined} />)
    expect(screen.getByText(/ai is analyzing snippet/i)).toBeInTheDocument()
  })

  it('shows error message when error is provided', () => {
    render(
      <ReviewPanel
        review={undefined}
        isLoading={false}
        error={new Error('ANTHROPIC_API_KEY is not set')}
      />
    )
    expect(screen.getByText(/ANTHROPIC_API_KEY is not set/)).toBeInTheDocument()
  })

  it('renders summary when present in partial review', () => {
    render(<ReviewPanel review={{ summary: 'Looks risky' }} isLoading={true} error={undefined} />)
    expect(screen.getByText('Looks risky')).toBeInTheDocument()
  })

  it('renders quality score gauge and dimensions when all 5 dimensions are present', () => {
    render(
      <ReviewPanel
        review={{
          dimensions: {
            security: 8,
            correctness: 7,
            maintainability: 8,
            performance: 6,
            robustness: 7,
          },
        }}
        isLoading={true}
        error={undefined}
      />
    )
    expect(screen.getByText('Quality Score')).toBeInTheDocument()
    expect(screen.getByText(/Security \(30%\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Correctness \(30%\)/i)).toBeInTheDocument()
  })

  it('renders bugs when present', () => {
    render(
      <ReviewPanel
        review={{
          bugs: [{ line: 'line 9', description: 'Off-by-one error', severity: 'high' }],
        }}
        isLoading={true}
        error={undefined}
      />
    )
    expect(screen.getByText('Off-by-one error')).toBeInTheDocument()
  })

  it('renders security issues when present', () => {
    render(
      <ReviewPanel
        review={{
          security: [{ description: 'SQL injection', severity: 'high' }],
        }}
        isLoading={true}
        error={undefined}
      />
    )
    expect(screen.getByText('SQL injection')).toBeInTheDocument()
  })

  it('renders suggestions when present', () => {
    render(
      <ReviewPanel
        review={{ suggestions: ['Use a Map'] }}
        isLoading={true}
        error={undefined}
      />
    )
    expect(screen.getByText('Use a Map')).toBeInTheDocument()
  })

  it('renders positives when present', () => {
    render(
      <ReviewPanel
        review={{ positives: ['Good naming'] }}
        isLoading={true}
        error={undefined}
      />
    )
    expect(screen.getByText('Good naming')).toBeInTheDocument()
  })

  it('shows Copy Report button only when done loading', () => {
    render(<ReviewPanel review={fullReview} isLoading={false} error={undefined} />)
    expect(screen.getByRole('button', { name: /copy report/i })).toBeInTheDocument()
  })

  it('does not show Copy Report button while loading', () => {
    render(<ReviewPanel review={fullReview} isLoading={true} error={undefined} />)
    expect(screen.queryByRole('button', { name: /copy report/i })).not.toBeInTheDocument()
  })

  it('copies markdown to clipboard when Copy Report is clicked', async () => {
    Object.assign(navigator, {
      clipboard: { writeText: jest.fn().mockResolvedValue(undefined) },
    })
    render(<ReviewPanel review={fullReview} isLoading={false} error={undefined} />)
    await userEvent.click(screen.getByRole('button', { name: /copy report/i }))
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining('Overall Quality Score')
    )
  })
})
