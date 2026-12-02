# ADR-007 — User-selected AI providers and models

Date: 2026-12-02. Status: Accepted product direction, explicitly requested by owner
in conversation: replace the Gemini-only integration requirement with an option to
integrate other AI models. This updates the earlier Gemini-specific design; the full
curriculum/roadmap/mentor scope and sequential milestone gates remain.

## Decision

Provide authenticated AI connections at /settings/ai. A verified student can choose a
provider, enter an exact text-model identifier and their API key, consent to provider
requests, save/update, test and disconnect. Support native OpenAI Responses, Gemini
Generate Content, Anthropic Messages, and OpenAI-compatible Chat Completions protocols.
Presets are OpenAI, Gemini, Anthropic, OpenRouter and Groq. Operators may register
additional compatible endpoints with AI_CUSTOM_PROVIDERS; clients cannot submit URLs,
headers, prompts, owner IDs or encryption material. No dependency installation required.
This supports models available through these protocols, not every possible AI API,
modality, authentication method or model capability. No fabricated model catalog.

## Boundaries

API keys are transient password inputs, not browser storage or Query cache entries.
The backend encrypts keys with AES-256-GCM and fresh 12-byte IVs; authenticated context
binds owner, provider and endpoint. Firestore stores ciphertext under an owner-scoped
private document. Read/status/test responses never contain keys or ciphertext. Rules
deny direct browser reads/writes, including by the owner. Metadata logs omit bodies,
headers, queries and provider errors. Secrets are not committed or printed.

Local development generates an ignored 0600 key at .local/credentials/ai-vault.key.
Staging/production requires a backend-only AI_CREDENTIAL_ENCRYPTION_KEY supplied through
an approved secret facility; connections remain unavailable without it. A lost/changed
master key requires students to re-enter credentials. Production key rotation/backup
management and secret-manager deployment are not implemented by this local feature.

Endpoint registration is an operator trust boundary. HTTPS is mandatory except an
explicit loopback HTTP endpoint in local/test mode. No browser-supplied endpoints;
no redirects. Operators must approve provider/data terms and egress targets before
configuration. URL username/password/query/fragment are rejected. A changed provider
endpoint requires a fresh key before any further request to that endpoint.

Testing sends a fixed nonprivate prompt only after the student clicks Test connection.
It uses a 15-second deadline, 512 output-token ceiling and 256 KiB response limit, with
no tools or retries. Shared Firestore reservations allow at most one test per 30 seconds
and 20/day per owner. A unique configuration ID prevents stale results marking a changed
or disconnected/reconnected configuration successful. Provider replies are parsed as text,
never executed or used to authorize queries/roles/grades. Generic sanitized errors only.

## Consequences and evidence

Existing local authentication and deny rules are retained. AI settings are implemented
before the mentor because of the owner's direct request. Connecting a model does not
claim the future mentor or roadmap generator is implemented. Real provider-account tests
remain unverified; automated QA uses synthetic credentials and a local fixture service.
See ../test-reports/M02_AI_CONNECTIONS_CHECKS.md. No paid activation or deployment.

Official protocol references reviewed before implementation:
[OpenAI Responses](https://developers.openai.com/api/reference/resources/responses/methods/create),
[Gemini Generate Content](https://aistudio.google.com/api-reference/generate-content),
[Anthropic Messages](https://platform.claude.com/docs/en/api/messages),
[Anthropic versioning](https://platform.claude.com/docs/en/api/versioning),
[OpenRouter compatibility](https://openrouter.ai/docs/api_reference/overview),
[Groq compatibility](https://console.groq.com/docs/openai).
