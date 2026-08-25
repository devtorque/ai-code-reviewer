# Privacy, Security & Data Handling Policy

**AI Code Reviewer** is built with a privacy-first, zero-persistence architecture designed for safe code analysis and demonstration.

---

## 1. Data Transmission & In-Memory Processing

* **In-Memory Streaming:** Submitted source code snippets are processed strictly in server memory and streamed to the selected AI provider.
* **No Database or Persistent Storage:** The application does not store, index, or persist submitted source code snippets, review findings, or user identifiers in any database or file storage.
* **Zero Source Code in Application Logs:** Structured application telemetry logs contain only performance metadata (`timestamp`, `model`, `durationMs`, `status`). Raw source code and detected secrets are **never** logged to stdout/stderr, server logs, or third-party error monitoring tools.

---

## 2. API Providers & Model Processing

When you trigger a review, your code is transmitted over HTTPS directly to the model provider selected:

| Provider | Transmission Endpoint | Provider Data Policy |
|---|---|---|
| **Anthropic** (`Claude Sonnet`) | `api.anthropic.com` | API inputs are not used to train generative models per [Anthropic Commercial Terms](https://www.anthropic.com/legal/commercial-terms). |
| **OpenAI** (`GPT-4o`) | `api.openai.com` | API inputs are not used to train generative models per [OpenAI Business Privacy](https://openai.com/enterprise-privacy). |
| **Ollama (Local)** | Localhost (`127.0.0.1:11434`) | Code never leaves your local machine. |

---

## 3. Ephemeral Custom API Keys (BYOK)

If you supply a custom API key via the **Bring Your Own Key (BYOK)** interface:
* **Ephemeral Memory Only:** Custom API keys reside solely in volatile React state in your browser session and are **never** written to `localStorage` or browser cookies.
* **Zero Server Persistence:** The key is transmitted over TLS per-request directly to the corresponding provider client instance and is never stored, cached, or logged on the server.
* **Provider Isolation:** An Anthropic key is routed strictly to Anthropic; an OpenAI key is routed strictly to OpenAI.

---

## 4. Pre-Flight Secret Warning Heuristics

The application includes in-browser and server-side heuristic scanners that detect common credential formats (e.g. AWS access keys, OpenAI/Anthropic keys, GitHub tokens, database connection strings, JWTs). 

* **Warning Heuristic:** This scanner is a pre-flight UX safety check to help prevent accidental credential leaks. It is not an ironclad security boundary.
* **Remediation Advice:** If a secret is detected, rotate the compromised credential immediately with your provider. Redacting code after accidental exposure does not invalidate an active secret.

---

## 5. Review Scope & Automated Limitations

* **Snippet Context:** All reviews and quality scores apply strictly to the submitted code snippet (`reviewScope: snippet`) and do not evaluate whole-repository or runtime production architectures.
* **Complement to Peer Review:** AI Code Reviewer provides automated static analysis to supplement peer code reviews. It does not execute untrusted code in a runtime sandbox.
