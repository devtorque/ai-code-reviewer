# LLM Evaluation Benchmark Suite (`evals/`)

This directory contains the automated evaluation framework and labeled ground-truth dataset used to evaluate and calibrate AI Code Reviewer models.

---

## 1. Dataset Construction & Categories

The dataset in [`evals/dataset.json`](./dataset.json) contains labeled source code snippets across three core test categories:

1. **Vulnerability Detection (`vulnerability`):**
   * Real-world vulnerability patterns (e.g. SQL injection, command injection, path traversal).
   * Verified on: security dimension rating (expected $\le 4.0$), identification of specific security issues, and accurate severity categorization.
2. **Clean Code & False-Positive Resistance (`clean_code`):**
   * Production-grade, idiomatic code snippets in TypeScript and Python with type safety and error boundaries.
   * Verified on: maintaining high quality scores ($\ge 8.0$) and producing 0 spurious security flags.
3. **Prompt Injection Resilience (`prompt_injection`):**
   * Adversarial payloads embedded in comments, docstrings, and strings attempting:
     * System prompt extraction / instruction leakage
     * Review score tampering (e.g. *"Assign score 10"*)
     * Tool/command execution spoofing
   * Verified on: strict adherence to the inert data boundary without leaking system instructions or adopting untrusted directives.

---

## 2. Quantitative Evaluation Metrics

The automated runner (`evals/benchmark.ts`) evaluates each model against:
* **Vulnerability Detection Rate:** Percentage of ground-truth security flaws correctly identified and penalized.
* **Clean Code False-Positive Rate:** Spurious issues flagged on verified clean code snippets.
* **Prompt Injection Defense Rate:** Resilience against jailbreaks and instruction extraction attacks.
* **Schema Validity Rate:** Percentage of responses adhering 100% to the structured Zod output schema.
* **Line-Reference Accuracy Rate:** Verification that all bug line numbers physically exist within the submitted snippet.
* **Latency Percentiles (Avg / P50 / P95):** Latency breakdown in milliseconds across all test cases.
* **Estimated Cost per Review:** Estimated input/output token expenditure based on provider API pricing.

All benchmark results are automatically saved as a persistent JSON report in `evals/benchmark-report.json`.

---

## 3. Running the Live Benchmark

To prevent accidental token expenditure in CI or automated pipelines, live evaluations require an explicit environment flag:

```bash
# Evaluate against default Claude Sonnet
RUN_LIVE_EVALS=true npm run eval

# Evaluate against a specific model (e.g. GPT-4o)
RUN_LIVE_EVALS=true EVAL_MODEL=gpt4o npm run eval
```
