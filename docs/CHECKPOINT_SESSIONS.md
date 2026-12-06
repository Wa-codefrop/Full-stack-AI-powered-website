# Owner checkpoint sessions — 2026-12-06

Approved checkpoint definitions now issue actual student sessions with saved responses,
server timing and immutable objective submissions. These use separate contracts/storage
from practice. They do not yet accept practical evaluations, create M03 receipts, award
mastery, generate remedial lessons or provide an exam UI. Full scope stays in the M05 plan.

## APIs and issuance

All operations below are under /api/v1 and require a revocation-checked Firebase token,
no-store and the existing atomic per-owner API rate limit. Creation also requires verified
email. Curriculum/assessment publisher capabilities grant no private-session override.

| Operation | Behavior |
|---|---|
| POST /checkpoint-sessions | Approved checkpoint {id,version} and owned memoryMapId; Idempotency-Key UUID identifies the owner session |
| GET /checkpoint-sessions | Own history summaries; limit 1–20/default 10, owner-bound cursor, document-ID order |
| GET /checkpoint-sessions/:id | Own pinned paper, saved answers/flags and serverTime; result null while active |
| PUT /checkpoint-sessions/:id/responses | Revision plus UUID binds answer/flag patches; no client grades or timer controls |
| POST /checkpoint-sessions/:id/submit | Optional final responses before deadline; immutable objective result and pending practical review |

Issuance loads an actual approved definition and verifies exact bank/source material.
The owner must have that curriculum version and topic in the selected M03 memory map,
with prerequisite mastery satisfied by M03's current projection. Personal nodes, another
owner's map and mismatched source versions cannot qualify. Existing memory-map identifiers
are opaque references, retained exactly as M03 stores them. Students cannot change the
approved question count, thresholds, duration, source, owner or score.

A private random seed orders all assigned questions/options. Definition/approval time,
questions, rubrics, separate reviewed keys and practical material are pinned at issuance.
No fake administrator identity is used: the publishing authority check is separate from
the internal source validator used after reading an approved version. No source/student
content is logged or sent to an AI provider. Programming responses remain inert text.

## Saves, deadlines and retries

At most one active and 100 saved checkpoint sessions per owner; this is separate from
practice quotas. A maximum 1000 saves bounds each session; final submission still works.
Public paper is capped 450000 UTF-8 JSON bytes, private material 800000, saved state 800000
and submission 400000, under the existing 64 KiB request limit. Large responses can be
patched in batches. Oversize issuance fails without records/quota consumption.

The server owns start/deadline. Reloads and exact creation UUID retries preserve paper,
responses and timing, including when source/map/definition records become unavailable.
A different creation payload under the same UUID conflicts. Checkpoint session/operation
UUIDs are normalized within their own namespace; memory-map references follow M03's
existing identifier semantics. No practice record can be promoted through this API.

Saves require expectedRevision and unique issued response/flag IDs. Shared validation
preserves exact untrimmed text, rejects unknown options and uses exact sets for multi-
select. UUIDs bind action/content; exact old retries return current state without rewinding
new saves. Independent repository instances use database transactions, not process locks.

At or after deadline, valid reads/history/creation checks and mutations materialize
submission from only accepted saved answers. submittedAt stays the original deadline.
Late submit cannot append answers; late save commits expiry before returning409. Manual
final edits, concurrent saves and manual/expiry races produce one immutable submission,
lifecycle event and active-slot release. No background scheduler is claimed. A backwards
server clock cannot put manual submittedAt before startedAt.

## Results, storage and remaining integration

Submission deterministically grades objective answers using checkpoint-v1 and the pinned
administrator threshold. Objective review keys/explanations appear only after the server
transaction commits submitted status. Practical work stays not-evaluated/pending; even
perfect MCQs cannot produce overall passed or mastery. No memory state, evidence score,
receipt or guided unlock is written. Corrective-practice is a calculation outcome only.

Owner data lives below users/{uid}: checkpointSessions/{id} contains public-to-owner state
and private integrity/issue hashes; checkpointSessionMaterial/{id} stores seed/material and
paper binding; checkpointSessionSubmissions/{id} stores the immutable result/submit binding.
Nested operations/events hold content-free replay/lifecycle metadata. private/
checkpointSessionQuota coordinates active/saved limits. No protected source keys, hashes,
reviewer identities or seeds enter active DTOs or history summaries. All direct client
Firestore access is denied, even to the owner or publishers. State/material/result hashes
bind ownership, pinned paper and accepted answers; invalid stored state fails closed.
Index exemptions are source configuration only, not cloud deployment.

Next add authorized immutable practical evaluation provenance/consent, version/exact-
response binding and atomic M03 evidence receipts. Keep approved policy, scored revision,
consistency and prerequisites as separate M03 mastery requirements. Remediation/unlocks,
legacy mocks, full Part B safeguards, question reports and accessible exam/history UI remain.
No provider key/call, live code execution, new dependency, paid activation or deployment.
Evidence: test-reports/M05_CHECKPOINT_SESSION_CHECKS.md.
