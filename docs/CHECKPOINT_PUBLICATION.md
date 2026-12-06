# Approved checkpoint definitions — 2026-12-06

M05 now persists immutable curriculum-approved checkpoint definitions. This connects the
previous grading core's requirement validation to protected publication/inspection APIs
and safe shared metadata. Owner checkpoint session APIs are now documented in CHECKPOINT_SESSIONS.md. This
publication module does not grade practical work,
call a provider, write M03 evidence or unlock topics. Existing practice stays ineligible
for mastery. The full remainder stays in M05_IMPLEMENTATION_PLAN.

## APIs and authority

All paths below require a revocation-checked Firebase token and the existing atomic
per-owner API rate limit/no-store policy. No owner, role, approval actor/time, score or
mastery fields can be mass-assigned. Publication and exact-definition inspection require
verified curriculum:publish; assessment:publish/operations:read alone are insufficient.

| Method/path under /api/v1 | Behavior |
|---|---|
| POST /admin/assessment/checkpoint-versions | Approve a bounded reviewed definition with Idempotency-Key UUID; first 201, replay 200 |
| GET /admin/assessment/checkpoint-versions/:id/:version | Authorized inspection of definition references/configuration and metadata |
| GET /checkpoint-versions/:id/:version | Authenticated shared metadata only |
| GET /checkpoint-versions | Shared metadata list, limit 1–20/default 10 and 64-hex cursor, document-ID order |

Definitions pin curriculum/course/topic, reviewed bank and distinct objective/practical
question versions. Server validation checks actual reviewed keys and rubric/source/kind
membership via the bank repository and prepareCheckpoint; nothing serializes that private
material. Defaults remain objective 80%, each practical 80%, duration 30 minutes; authorized
administrators may configure bounded values. These are application checkpoint rules,
separate from official NSCT part timing and practice rounding. See CHECKPOINT_GRADING.

Metadata includes reference IDs, source/course/topic, question counts, thresholds/time
and server approvedAt. It excludes question references/content, keys, explanations,
approval identities, hashes and UUID bindings. Authorized inspection additionally returns
exact requirement reference arrays; it still contains no prompts, options or private keys.
Approval records a verified administrator's explicit review, not independent pedagogy or
real-model grading quality. No role-grant or public score-setting endpoint was added.

## Atomic publication and integrity

checkpointDefinitionVersions/{sha256([id,version])} stores canonical definition, integrity
hashes, safe metadata and server-only approval actor/time/request/audit binding. The
checkpointDefinitionRequests namespace binds actor plus lowercase UUID to exact resource
and canonical payload. Reference order and omitted/default settings normalize before
hashing. The same version's settings cannot be overwritten; changed content requires a
new version. A UUID cannot be rebound to another resource/content for the same actor.

Version, UUID binding and content-free auditEvents entry commit in one Firestore
transaction. Concurrent publishers/replicas produce one version/approval audit. Exact
retries with the same/new UUID or another authorized publisher retain the original
approval and return 200, without a second audit. Existing-approved lookup occurs before
loading source material, so approved metadata/inspection/retries survive missing source
records. This is not a promise that a missing/corrupt source can issue a new checkpoint.
New definitions still require valid source material. No question keys are copied here.

Reads/replays validate stored structure, document/version identity, definition/metadata
hashes and metadata reconstructed from the original approval time. Corrupt state and
orphan request/audit records fail closed. Direct client Firestore access remains denied,
even to publishers. Definition payload index exemption is source configuration only;
no cloud indexes, deployment, paid resources, provider request or code execution occurred.

Owner checkpoint issuance/pinned snapshots now exist. Next implement authorized
immutable evaluator records/results and atomic M03 evidence receipts. Calculation pass
alone cannot bypass M03 approved policy, scored revision, consistency or prerequisites.
Evidence: test-reports/M05_CHECKPOINT_PUBLICATION_CHECKS.md.
