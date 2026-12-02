# M02 curriculum and roadmap report

Status: In Progress, partial implementation. M00/M01 completion gates and remote tags
are verified. No M02 completion tag or M03 work is permitted yet.

Owner-directed work first: a provider-neutral AI integration option replaces the earlier
Gemini-only requirement (ADR-007). /settings/ai provides provider and exact model selection,
encrypted owner-scoped key storage, explicit consent, connection tests and credential deletion.
OpenAI/Gemini/Anthropic and compatible Chat Completions adapters are implemented; presets
also include OpenRouter/Groq, with additional endpoints restricted to operator registration.
No real vendor/account integration test or universal model compatibility is claimed.

Executed local evidence: 47 policy/protocol/schema unit tests, 11 real Firebase integration
cases and four Chromium journeys passed. Covered API/contracts have 100% lines/statements/
functions and 94.3% branches. See [connection test report](../test-reports/M02_AI_CONNECTIONS_CHECKS.md).
Type/build/lint/format/secrets gates are retained; remote publication/CI is the next checkpoint.

Remaining full M02 scope: versioned generic curricula and the source-preserving 149-topic
HEC import; optional minimized editable onboarding; manual, generated, hybrid and 53-day
template roadmaps; deterministic DAG/calendar/budget constraints; all requested edits,
views and exports; owner persistence and optimistic revisions; approved rescheduling that
preserves completed work/history; actual AI recommendations behind the selected provider;
business/security/regression verification, documentation and protected Git/CI/merge/tag gates.
Connecting a model is not a roadmap generator or mentor. No remaining scope is silently waived.
