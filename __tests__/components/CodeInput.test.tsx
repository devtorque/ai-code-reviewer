import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CodeInput } from '@/components/CodeInput'

jest.mock('react-syntax-highlighter', () => ({
  Prism: ({ children }: { children: React.ReactNode }) => <pre>{children}</pre>,
}))
jest.mock('react-syntax-highlighter/dist/esm/styles/prism', () => ({
  vscDarkPlus: {},
}))

const mockOnSubmit = jest.fn()

describe('CodeInput', () => {
  beforeEach(() => mockOnSubmit.mockClear())

  it('renders the textarea', () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    expect(screen.getByRole('textbox')).toBeInTheDocument()
  })

  it('renders the Review Code button', () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    expect(screen.getByRole('button', { name: /review code/i })).toBeInTheDocument()
  })

  it('renders the Load Example button', () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    expect(screen.getByRole('button', { name: /load example/i })).toBeInTheDocument()
  })

  it('shows Reviewing... and disables button while loading', () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={true} />)
    expect(screen.getByRole('button', { name: /reviewing/i })).toBeDisabled()
  })

  it('calls onSubmit with code, language, and model when submitted', async () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    const textarea = screen.getByRole('textbox')
    await userEvent.type(textarea, 'const x = 1')
    fireEvent.click(screen.getByRole('button', { name: /review code/i }))
    expect(mockOnSubmit).toHaveBeenCalledWith(
      'const x = 1',
      expect.any(String),
      expect.stringMatching(/claude|gpt4o|ollama/)
    )
  })

  it('pre-fills textarea when Load Example is clicked', async () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    fireEvent.click(screen.getByRole('button', { name: /load example/i }))
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement
    expect(textarea.value).toContain('SELECT')
  })

  it('disables Review Code button when textarea is empty', () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    expect(screen.getByRole('button', { name: /review code/i })).toBeDisabled()
  })
})
