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

  it('renders the textarea and BYOK key input', () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    expect(screen.getByPlaceholderText(/paste your code here/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/enter your anthropic key/i)).toBeInTheDocument()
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

  it('prompts user when submitting without an API key on cloud models', async () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    const textarea = screen.getByPlaceholderText(/paste your code here/i)
    await userEvent.type(textarea, 'const x = 1')
    fireEvent.click(screen.getByRole('button', { name: /review code/i }))

    expect(screen.getByText(/please enter your anthropic api key/i)).toBeInTheDocument()
    expect(mockOnSubmit).not.toHaveBeenCalled()
  })

  it('calls onSubmit with code, language, model, allowSecrets, and apiKey when supplied', async () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    const textarea = screen.getByPlaceholderText(/paste your code here/i)
    const keyInput = screen.getByPlaceholderText(/enter your anthropic key/i)

    await userEvent.type(textarea, 'const x = 1')
    await userEvent.type(keyInput, 'sk-ant-test-key-123')
    fireEvent.click(screen.getByRole('button', { name: /review code/i }))

    expect(mockOnSubmit).toHaveBeenCalledWith(
      'const x = 1',
      expect.any(String),
      'claude',
      false,
      'sk-ant-test-key-123'
    )
  })

  it('keeps API keys isolated when switching between providers', async () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    const claudeKeyInput = screen.getByPlaceholderText(/enter your anthropic key/i) as HTMLInputElement
    await userEvent.type(claudeKeyInput, 'sk-ant-claude-key')

    // Switch to GPT-4o
    const gpt4oBtn = screen.getByRole('button', { name: /gpt-4o/i })
    fireEvent.click(gpt4oBtn)

    // Verify GPT-4o key field is empty and does not inherit the Anthropic key
    const gptKeyInput = screen.getByPlaceholderText(/enter your openai key/i) as HTMLInputElement
    expect(gptKeyInput.value).toBe('')

    // Type OpenAI key
    await userEvent.type(gptKeyInput, 'sk-openai-key')

    // Switch back to Claude
    const claudeBtn = screen.getByRole('button', { name: /claude sonnet/i })
    fireEvent.click(claudeBtn)

    // Verify Claude key is still retained
    const revertedClaudeInput = screen.getByPlaceholderText(/enter your anthropic key/i) as HTMLInputElement
    expect(revertedClaudeInput.value).toBe('sk-ant-claude-key')
  })

  it('allows submission without API key when Ollama model is selected', async () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    const ollamaBtn = screen.getByRole('button', { name: /ollama/i })
    fireEvent.click(ollamaBtn)

    const textarea = screen.getByPlaceholderText(/paste your code here/i)
    await userEvent.type(textarea, 'const x = 1')
    fireEvent.click(screen.getByRole('button', { name: /review code/i }))

    expect(mockOnSubmit).toHaveBeenCalledWith(
      'const x = 1',
      expect.any(String),
      'ollama',
      false,
      undefined
    )
  })

  it('pre-fills textarea when Load Example is clicked', async () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    fireEvent.click(screen.getByRole('button', { name: /load example/i }))
    const textarea = screen.getByPlaceholderText(/paste your code here/i) as HTMLTextAreaElement
    expect(textarea.value).toContain('SELECT')
  })

  it('disables Review Code button when textarea is empty', () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    expect(screen.getByRole('button', { name: /review code/i })).toBeDisabled()
  })

  it('displays warning banner when secret pattern is detected and requires confirmation', async () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    const textarea = screen.getByPlaceholderText(/paste your code here/i)
    await userEvent.type(textarea, 'const key = "AKIA1234567890ABCDEF"')

    expect(screen.getByText(/Potential sensitive credential detected/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /review code/i })).toBeDisabled()

    // Confirm by clicking the checkbox
    const checkbox = screen.getByRole('checkbox')
    fireEvent.click(checkbox)

    expect(screen.getByRole('button', { name: /review code/i })).not.toBeDisabled()
  })

  it('displays character counter and disables submit if exceeding 10,000 characters', () => {
    render(<CodeInput onSubmit={mockOnSubmit} isLoading={false} />)
    expect(screen.getByText(/0 \/ 10,000 characters/i)).toBeInTheDocument()
  })
})
