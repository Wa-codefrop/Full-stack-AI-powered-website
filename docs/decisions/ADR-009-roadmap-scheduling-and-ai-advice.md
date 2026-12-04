# ADR-009 — Deterministic calendar and bounded AI priority advice

Date: 2026-12-03. Status: implementation direction within the authorized M02 scope.
This follows the full brief §§5–7 and accepted ADR-007/ADR-008; it does not waive work.

The deterministic compiler/scheduler owns source coverage, dates, study capacity,
prerequisites, explicit exclusions and feasibility. AI can recommend an ordering of
selected course IDs and a bounded explanation. It cannot remove source topics, set
earned grades/mastery, change deadlines or choose repositories/queries/tools. Manual,
template and deterministic planning remain available without a model connection.

AI/hybrid creation uses the student's saved provider/model only after verified-email
and explicit plan-specific consent. The external payload is minimized to a bounded
objective, programme, selected public course IDs/names and weak/strong/priority choices.
Names, institution, email, credentials, private files, conversations and assessment
records are excluded. Availability/deadlines are processed by the deterministic engine;
they need not be sent to obtain course priority advice. Goals are untrusted data, not
instructions. Strict output validation and allowed IDs are the enforcement boundary.

Creation reservations bind owner, UUID request ID, input hash and selected connection.
A repeated successful request reuses its saved advice; a pending/failed request cannot
automatically invoke the provider again. A new retry is an explicit student action.
Reserve quota transactionally before egress: at most five roadmap advice requests per
UTC day per owner, at least 30 seconds apart across replicas. No automatic retries.
Use the existing 15-second/512-output-token/256-KiB response transport limits. Failures
remain charged to the reservation because provider cost may already have occurred.
Provider configuration changes during a request reject stale advice.

Rescheduling does not silently make a new provider request. It may reuse saved course
advice, clearly labelled, while recomputing constraints deterministically. Major changes
produce a persisted proposal and require explicit approval against its base revision.
Completed task records/allocations and history remain immutable. Archived plans can be
duplicated into fresh checklists without copying completion claims.

Synthetic fixtures can verify transport, privacy, output-schema and quota behavior;
they do not prove a particular real vendor/model account works. Real account validation,
cost observations and production IAM/secret operations remain explicitly unverified.
No development-agent paid provider call or deployment is authorized by this decision.
