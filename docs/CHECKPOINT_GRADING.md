# Checkpoint grading core — 2026-12-06

M05 now has a working internal calculation and material-validation module in
apps/api/src/assessments/checkpoint-grading.ts, with shared strict contracts in
packages/contracts/src/checkpoint.ts. This is the next foundation after timed practice.
Approved policy publication now exists (CHECKPOINT_PUBLICATION.md). This core does not
expose student issuance, evaluator calls, trusted memory receipts, guided unlocks or a
checkpoint UI. Practice remains unchanged.

## Definition and authority

prepareCheckpoint requires a verified curriculum:publish identity before accepting a
proposed definition. assessment:publish or operations:read alone is insufficient. This
is the shared authorization check used by actual protected publication, which verifies
tokens and persists immutable versions with transactional approval audit. A parsed
definition or reviewed:true flag alone grants no authority.

A definition pins curriculum/course/topic, bank and distinct objective/practical question
versions. It selects 1–50 one-mark objective questions and 1–10 practical/programming text
questions from that bank; missing references, another source/topic or incompatible rubric
fail closed. Reviewed objective keys remain backend-only. Every practical pins its rubric
version/kind/source. Material is cloned and revalidated before calculation, including
review status, IDs/versions, duplicate normalized prompts and course/topic membership.

Application defaults are 80% objective, 80% per practical and 30 minutes per checkpoint.
The default objective threshold follows brief §11.1. The practical percentage/time are
explicit configurable application defaults, not official NSCT rules. Thresholds accept
integer 1–100 and duration 1–180 minutes. Rubric minimum levels also remain mandatory.
The time field is validated configuration only; no checkpoint timer is shipped by this core.
NSCT Part A/Part B durations and the existing practice policy remain separate.

## Deterministic arithmetic and evidence

Objective grading reuses backend exact-set comparison, no AI, partial credit or negative
marking. Unknown questions/options, duplicate responses and incompatible response kinds
fail validation. Missing/empty selections are unanswered. The pass comparison uses integer
marks against the configured threshold; rounded display percentages cannot change it.

A practical evaluation must supply exactly one rating for every rubric criterion, level
0–4, a bounded explanation and up to three exact evidence spans. Positive levels require
nonblank submitted work and at least one exact quote. Spans use JavaScript UTF-16 offsets
into the untrimmed response; no whitespace/Unicode normalization rewrites student evidence.
Blank work can receive honest level-zero ratings, which fail the percentage gate.

The server computes sum(weight × level) as an integer 0–400, then divides by four for
percentage. Every criterion must reach its own configured minimum and every practical
must meet its configured percentage. A strong weighted average cannot hide a failed
required criterion, nor can one practical compensate for another.

Evaluations are explicitly human-reviewed or AI-assisted; AI metadata requires provider
and model. Model output accepts no score, pass or mastery fields. The internal evaluation
envelope binds question/rubric versions and a SHA-256 digest of the entire exact response encoded as UTF-16LE;
duplicate evaluation IDs across questions and reuse after response changes are rejected.
The future evaluator service must construct those bindings from the submitted snapshot,
not from model-selected authority. UTF-16LE preserves lone surrogate code units too;
UTF-8 replacement encoding must not collapse different response strings. Quote alignment validates attribution, not the semantic
quality of a rating; real-provider quality, consent, moderation and durable review history
remain unimplemented/unverified here. No provider request or key was needed for this work.

## Decision and remaining integration

An objective or reviewed practical failure returns needs-corrective-practice. If objectives
pass but practical evaluations are missing, the decision remains pending-practical-review.
Only complete passing components yield passed. These are calculation outcomes; no client
route can submit them, no remediation lesson is automatically generated and no score or
memory is written. masteryAwarded remains false even for passed. M03 still requires its
approved policy, revision evidence, consistency and prerequisite checks before mastery.

Administrator publication/audit is now implemented. Next integrate owner-bound checkpoint issuance
and timing, authorized evaluator provenance/consent, durable immutable results and atomic
M03 evidence receipts. Failed checkpoints need corrective mentor/practice orchestration;
guided unlocks must respect all M03 criteria. Keep practice mastery-ineligible. Complete
Part B/legacy mocks, reports and accessible exam/checkpoint UI remain in the M05 plan.
No student code execution, dependency change, cloud deployment or paid activation.

Evidence: test-reports/M05_CHECKPOINT_CORE_CHECKS.md. The full milestone remains In Progress.
