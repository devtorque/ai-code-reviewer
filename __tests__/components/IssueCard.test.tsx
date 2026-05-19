import { render, screen } from '@testing-library/react'
import { IssueCard } from '@/components/IssueCard'

describe('IssueCard', () => {
  it('renders the description', () => {
    render(<IssueCard severity="high" description="SQL injection risk" />)
    expect(screen.getByText('SQL injection risk')).toBeInTheDocument()
  })

  it('renders the severity badge', () => {
    render(<IssueCard severity="medium" description="Unused variable" />)
    expect(screen.getByText('Medium')).toBeInTheDocument()
  })

  it('renders line reference when provided', () => {
    render(<IssueCard severity="low" description="Missing semicolon" line="line 42" />)
    expect(screen.getByText('line 42')).toBeInTheDocument()
  })

  it('does not render line element when line is not provided', () => {
    render(<IssueCard severity="high" description="XSS vulnerability" />)
    expect(screen.queryByText(/line/i)).not.toBeInTheDocument()
  })

  it('applies red styling for high severity', () => {
    render(<IssueCard severity="high" description="Critical bug" />)
    const badge = screen.getByText('High')
    expect(badge.className).toContain('bg-red-500')
  })

  it('applies amber styling for medium severity', () => {
    render(<IssueCard severity="medium" description="Warning" />)
    const badge = screen.getByText('Medium')
    expect(badge.className).toContain('bg-amber-400')
  })

  it('applies blue styling for low severity', () => {
    render(<IssueCard severity="low" description="Minor" />)
    const badge = screen.getByText('Low')
    expect(badge.className).toContain('bg-blue-400')
  })
})
