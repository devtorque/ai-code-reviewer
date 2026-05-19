import { render, screen } from '@testing-library/react'
import Page from '@/app/page'

jest.mock('@ai-sdk/react', () => ({
  experimental_useObject: jest.fn().mockReturnValue({
    object: undefined,
    isLoading: false,
    error: undefined,
    submit: jest.fn(),
  }),
}))

jest.mock('react-syntax-highlighter', () => ({
  Prism: ({ children }: { children: React.ReactNode }) => <pre>{children}</pre>,
}))

jest.mock('react-syntax-highlighter/dist/esm/styles/prism', () => ({
  vscDarkPlus: {},
}))

describe('Page', () => {
  it('renders the app title', () => {
    render(<Page />)
    expect(screen.getByText(/ai code reviewer/i)).toBeInTheDocument()
  })

  it('renders the code input area', () => {
    render(<Page />)
    expect(screen.getByRole('textbox')).toBeInTheDocument()
  })

  it('renders the review panel placeholder', () => {
    render(<Page />)
    expect(screen.getByText(/will appear here/i)).toBeInTheDocument()
  })
})
