# ADR-005 — Private context, consent and atomic quotas

Date: 2026-12-02. Status: Proposed design baseline within the requested stack;
deployment/platform purchases and unresolved alternatives are not approved.

## Context

Shared caches and unbounded retries can leak student content or overspend.

## Alternatives

Send full chats/documents each turn; public personalized cache; bounded owner-scoped adapter.

## Selected approach and rationale

Separate context namespaces, minimized retrieval, purpose/file consent, owner/revision/model cache keys and atomic token/byte/job reservations. Reduces privacy exposure and makes costs controllable.

## Consequences

Advantages: Saved content survives provider outage; reproducible usage accounting.

Disadvantages: Reconciliation and consent invalidation add operational complexity.

Security: No AI authorization/tools; data-use terms reviewed before private provider calls.

Cost: Choose model from quality/cost evaluation and set kill switches; no paid resources activated.

Migration: Provider interface and versioned prompts allow future migration with regression evaluation.
