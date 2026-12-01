---
name: free-llm-apis
description: Directory of free LLM APIs (293+ models, 23 providers) with base URLs, rate limits, context windows, credit-card requirements, API-key links and config snippets for tools like Claude Code, Cursor and Codex. Use when the user asks for a free or cheap LLM API, wants to compare free providers/models, needs an OpenAI-compatible base URL or model ID, or wants to configure a coding tool against a free backend.
---

# Free LLM APIs

Vendored from https://github.com/open-free-llm-api/awesome-freellm-apis (commit 53972a7, MIT license). Live data: https://freellm.net.

## Where to look

- `references/README.md` — full catalog: provider directory, quick-reference table of base URLs and key links, per-model limits, quick-start code.
- `references/status.json` — machine-readable provider status/limits; grep or parse with `jq` instead of reading whole.
- `references/STATUS.md` — human-readable live status snapshot.
- `references/code-examples/` — config snippets for Claude Code, Codex and Cursor.

## How to use

1. Grep `references/README.md` for the provider or model the user cares about rather than reading the whole file.
2. Prefer providers that need no credit card when the user hasn't said otherwise.
3. The snapshot ages; for current limits or availability, tell the user to confirm at freellm.net or the provider's site.
4. Never ask the user to paste API keys into chat; tell them to set them as environment variables.

## Caveat

Claude Code speaks the Anthropic Messages API. Most providers here expose only an OpenAI-compatible endpoint, so pointing `ANTHROPIC_BASE_URL` straight at them (as `code-examples/claude-code.md` suggests) generally needs a translating proxy (e.g. LiteLLM) or a provider that offers an Anthropic-compatible endpoint. Say so when recommending such a setup.
