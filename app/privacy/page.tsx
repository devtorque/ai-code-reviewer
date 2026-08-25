import Link from 'next/link'
import Image from 'next/image'

export const metadata = {
  title: 'Privacy & Security Policy | AI Code Reviewer',
  description: 'Privacy-first, zero-persistence architecture and data handling policy.',
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col">
      {/* Header */}
      <header className="shrink-0 border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
          <Image src="/image.png" alt="AI Code Reviewer" width={28} height={28} className="rounded" />
          <span className="text-lg font-semibold text-gray-100">AI Code Reviewer</span>
        </Link>
        <Link
          href="/"
          className="text-xs text-gray-400 border border-gray-700 px-3 py-1.5 rounded hover:bg-gray-800 hover:text-gray-200 transition-colors flex items-center gap-1.5"
        >
          <span>← Back to Reviewer</span>
        </Link>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-10 space-y-8 text-sm text-gray-300 leading-relaxed">
        <div>
          <h1 className="text-2xl font-bold text-gray-100 mb-2">Privacy, Security & Data Handling Policy</h1>
          <p className="text-gray-400">
            <strong>AI Code Reviewer</strong> is built with a privacy-first, zero-persistence architecture designed for safe code analysis and demonstration.
          </p>
        </div>

        <section className="space-y-3 bg-gray-900/50 border border-gray-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-gray-100 flex items-center gap-2">
            <span className="text-blue-400">1.</span> Data Transmission & In-Memory Processing
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-gray-300">
            <li>
              <strong>In-Memory Streaming:</strong> Submitted source code snippets are processed strictly in volatile server memory and streamed to the selected AI provider.
            </li>
            <li>
              <strong>No Database or Persistent Storage:</strong> The application does not store, index, or persist submitted source code snippets, review findings, or user identifiers in any database or file system.
            </li>
            <li>
              <strong>Zero Source Code in Telemetry Logs:</strong> Application logs contain only performance metadata (<code className="text-xs font-mono bg-gray-800 px-1 py-0.5 rounded text-gray-300">timestamp</code>, <code className="text-xs font-mono bg-gray-800 px-1 py-0.5 rounded text-gray-300">model</code>, <code className="text-xs font-mono bg-gray-800 px-1 py-0.5 rounded text-gray-300">durationMs</code>, <code className="text-xs font-mono bg-gray-800 px-1 py-0.5 rounded text-gray-300">status</code>). Raw source code and secrets are never logged.
            </li>
          </ul>
        </section>

        <section className="space-y-3 bg-gray-900/50 border border-gray-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-gray-100 flex items-center gap-2">
            <span className="text-blue-400">2.</span> AI Providers & Data Policies
          </h2>
          <p>
            When you trigger a review, your code is transmitted over TLS/HTTPS directly to the selected model provider:
          </p>
          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left border-collapse border border-gray-800 text-xs">
              <thead>
                <tr className="bg-gray-800/80 text-gray-200">
                  <th className="p-3 border border-gray-700 font-semibold">Provider</th>
                  <th className="p-3 border border-gray-700 font-semibold">Endpoint</th>
                  <th className="p-3 border border-gray-700 font-semibold">Data Policy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800 text-gray-300">
                <tr>
                  <td className="p-3 border border-gray-800 font-medium text-gray-200">Anthropic (Claude Sonnet)</td>
                  <td className="p-3 border border-gray-800 font-mono text-gray-400">api.anthropic.com</td>
                  <td className="p-3 border border-gray-800">
                    API inputs are not used for model training under Anthropic Commercial Terms.
                  </td>
                </tr>
                <tr>
                  <td className="p-3 border border-gray-800 font-medium text-gray-200">OpenAI (GPT-4o)</td>
                  <td className="p-3 border border-gray-800 font-mono text-gray-400">api.openai.com</td>
                  <td className="p-3 border border-gray-800">
                    API inputs are not used to train generative models under OpenAI Enterprise Privacy.
                  </td>
                </tr>
                <tr>
                  <td className="p-3 border border-gray-800 font-medium text-gray-200">Ollama (Local)</td>
                  <td className="p-3 border border-gray-800 font-mono text-gray-400">localhost:11434</td>
                  <td className="p-3 border border-gray-800">
                    Code executes locally on your device and never leaves your machine.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3 bg-gray-900/50 border border-gray-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-gray-100 flex items-center gap-2">
            <span className="text-blue-400">3.</span> Ephemeral Custom API Keys (BYOK)
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-gray-300">
            <li>
              <strong>Client Memory Only:</strong> Custom API keys reside solely in volatile React state in your browser session and are never written to <code className="text-xs font-mono bg-gray-800 px-1 py-0.5 rounded text-gray-300">localStorage</code> or browser cookies.
            </li>
            <li>
              <strong>Zero Server Persistence:</strong> The key is transmitted per-request over TLS directly to the corresponding provider client instance and is never stored or cached on the server.
            </li>
            <li>
              <strong>Provider Isolation:</strong> An Anthropic key is routed strictly to Anthropic; an OpenAI key is routed strictly to OpenAI.
            </li>
          </ul>
        </section>

        <section className="space-y-3 bg-gray-900/50 border border-gray-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-gray-100 flex items-center gap-2">
            <span className="text-blue-400">4.</span> Pre-Flight Secret Warning Heuristics
          </h2>
          <p>
            The application includes client and server heuristic scanners that detect common credential patterns (AWS keys, OpenAI/Anthropic keys, GitHub tokens, database URIs, JWTs, Bearer tokens).
          </p>
          <p className="text-amber-300/90 text-xs bg-amber-950/30 border border-amber-800/60 p-3 rounded-lg">
            ⚠️ <strong>Remediation Advice:</strong> If a real credential is ever exposed in code, rotate the compromised key immediately with your cloud provider. Redaction alone does not invalidate an active secret.
          </p>
        </section>

        <section className="space-y-3 bg-gray-900/50 border border-gray-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-gray-100 flex items-center gap-2">
            <span className="text-blue-400">5.</span> Review Scope & Limitations
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-gray-300">
            <li>
              <strong>Snippet Context:</strong> All reviews and quality scores apply strictly to the submitted code snippet (<code className="text-xs font-mono bg-gray-800 px-1 py-0.5 rounded text-gray-300">reviewScope: snippet</code>) and do not evaluate repository-wide or runtime infrastructure.
            </li>
            <li>
              <strong>Automated Analysis:</strong> AI Code Reviewer provides automated static analysis to supplement peer code reviews. It does not execute untrusted code in a runtime sandbox.
            </li>
          </ul>
        </section>
      </main>

      {/* Footer */}
      <footer className="shrink-0 border-t border-gray-800 px-6 py-4 text-center text-xs text-gray-500">
        AI Code Reviewer · Privacy & Security Policy
      </footer>
    </div>
  )
}
