# AI Code Reviewer

A full-stack web app that streams structured code reviews powered by Claude, GPT-4o, or a local Ollama model. Paste any code, pick a model, and get a live-streamed breakdown of bugs, security issues, suggestions, and an overall quality score.


## Features

- **Streaming reviews** — results stream in progressively using the Vercel AI SDK's `streamObject()`
- **Three AI providers** — Anthropic Claude Sonnet, OpenAI GPT-4o, or local Ollama (e.g. `codellama`)
- **Structured output** — every review is typed and validated with Zod: summary, quality score (0–10), bugs with severity, security issues, improvement suggestions, and positives
- **Syntax-highlighted editor** — write or paste code with live syntax highlighting for 10+ languages
- **Quality score gauge** — animated SVG ring showing the score color-coded (red / yellow / green)
- **Copy report** — export the full review as a Markdown string
- **New Review button** — instantly reset and start another review without refreshing the page
- **Dark theme** — fully dark UI with a clean split-pane layout

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| AI Streaming | Vercel AI SDK v6 (`streamObject`, `experimental_useObject`) |
| AI Providers | `@ai-sdk/anthropic`, `@ai-sdk/openai`, `ollama-ai-provider` |
| Schema / Validation | Zod |
| Styling | Tailwind CSS v3 |
| Syntax Highlighting | react-syntax-highlighter (Prism) |
| Testing | Jest 30 + React Testing Library |
| Language | TypeScript |

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com/devtorque/ai-code-reviewer.git
cd ai-code-reviewer
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in the keys for the providers you want to use:

```env
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...

# Only needed if using Ollama
OLLAMA_BASE_URL=http://localhost:11434/api
OLLAMA_MODEL=codellama
```

You only need to set the keys for providers you plan to use. The app gracefully returns an error if a key is missing when that model is selected.

### 3. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Using Ollama (local models)

1. Install [Ollama](https://ollama.com)
2. Pull a code model: `ollama pull codellama`
3. Make sure Ollama is running (`ollama serve`)
4. Set `OLLAMA_MODEL=codellama` in `.env.local` and select **Ollama** in the model picker

## Review Schema

Every review is streamed as a structured object validated against this Zod schema:

```ts
{
  summary: string
  qualityScore: number          // 0–10
  bugs: Array<{
    line: string
    description: string
    severity: 'low' | 'medium' | 'high'
  }>
  security: Array<{
    description: string
    severity: 'low' | 'medium' | 'high'
  }>
  suggestions: string[]
  positives: string[]
}
```

