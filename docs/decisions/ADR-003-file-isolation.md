# ADR-003 — Separate untrusted conversion from API

Date: 2026-12-02. Status: Proposed design baseline within the requested stack;
deployment/platform purchases and unresolved alternatives are not approved.

## Context

Native parsers and hostile documents can compromise processes or exhaust resources.

## Alternatives

Converters inside API; generic Cloud Run container; staged supervisor plus disposable restricted sandbox.

## Selected approach and rationale

Use staged per-job files and an unprivileged network-denied converter sandbox; supervisor alone owns scoped transfer credentials. Cloud Run hosting alone does not prove file isolation or egress denial.

## Consequences

Advantages: Compromise boundary and resource limits independent of API credentials.

Disadvantages: Additional worker setup, format testing and operating cost; final isolation platform undecided.

Security: No metadata/Internet/app-secret access; actual malicious synthetic fixtures before activation.

Cost: Delay worker provisioning until M07/M08; license/CPU/storage line items required.

Migration: If proposed platform cannot enforce boundary, present concrete alternative for owner approval.
