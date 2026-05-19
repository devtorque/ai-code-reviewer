import { render } from '@testing-library/react'
import { SkeletonReview } from '@/components/SkeletonReview'

describe('SkeletonReview', () => {
  it('renders without crashing', () => {
    const { container } = render(<SkeletonReview />)
    expect(container.firstChild).not.toBeNull()
  })

  it('contains animate-pulse class for loading indication', () => {
    const { container } = render(<SkeletonReview />)
    expect(container.querySelector('.animate-pulse')).not.toBeNull()
  })

  it('renders multiple placeholder bars', () => {
    const { container } = render(<SkeletonReview />)
    const bars = container.querySelectorAll('.bg-gray-700')
    expect(bars.length).toBeGreaterThan(3)
  })
})
