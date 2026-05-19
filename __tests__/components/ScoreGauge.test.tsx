import { render, screen } from '@testing-library/react'
import { ScoreGauge } from '@/components/ScoreGauge'

describe('ScoreGauge', () => {
  it('renders the score value', () => {
    render(<ScoreGauge score={7.5} />)
    expect(screen.getByText('7.5')).toBeInTheDocument()
  })

  it('renders "Quality Score" label', () => {
    render(<ScoreGauge score={5} />)
    expect(screen.getByText('Quality Score')).toBeInTheDocument()
  })

  it('uses red stroke for score below 4', () => {
    const { container } = render(<ScoreGauge score={2} />)
    const coloredCircle = container.querySelectorAll('circle')[1]
    expect(coloredCircle.getAttribute('stroke')).toBe('#ef4444')
  })

  it('uses yellow stroke for score between 4 and 7', () => {
    const { container } = render(<ScoreGauge score={5} />)
    const coloredCircle = container.querySelectorAll('circle')[1]
    expect(coloredCircle.getAttribute('stroke')).toBe('#facc15')
  })

  it('uses green stroke for score above 7', () => {
    const { container } = render(<ScoreGauge score={9} />)
    const coloredCircle = container.querySelectorAll('circle')[1]
    expect(coloredCircle.getAttribute('stroke')).toBe('#22c55e')
  })
})
