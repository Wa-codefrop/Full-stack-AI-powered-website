# M05 assessment implementation plan — 2026-12-05

Status: local items1–7 implemented and accepted; publication/external closure In Progress. Scope is the complete brief §§11–12, related onboarding/mentor/
memory/security clauses, ADR-008 active NSCT pattern and preserved legacy profile.
ADR-010 authorizes M05 while live-provider verification/M04 closure remain deferred.
Protected PR 15 integrated the M04 checkpoint into develop 6ad3c8481a72a7548a102aa07d7ad517dd870383;
exact develop CI 47523261139 passed and its tree equals the tested PR tree. Main and
completion tags remain M03. Branch: milestone/05-assessments. No paid call/deployment.

1. Core: strict public objective questions/answers and versioned subjective rubrics,
   private reviewed keys, duplicate checks, deterministic exact-set objective scoring,
   explicit integer NSCT blueprint and capacity-aware randomized paper assembly. Local
   core implemented; this alone is not an exposed assessment service or complete bank.
2. Implemented locally: capability-gated immutable bank/question/rubric publication with atomic audit and
   version manifests. Source/course/topic membership and AI-assisted provenance/review
   must be validated; never label practice items as official previous papers. Include
   single/multiple/true-false/scenario/short-answer/practical/code-output/debugging/
   programming/interview formats. Programming remains text/rubric only; no execution.
3. Owner-scoped immutable attempts with server timestamps/deadlines and version snapshots,
   atomic revision/UUID handling, saved answers/flags/navigation and submit/auto-expiry
   race convergence. Hide keys until authoritative submission. Preserve history/results,
   total/subject/topic performance, correct/incorrect/unanswered/time and comparisons.
4. Checkpoint >=80% objective plus configured practical rubric and trusted M03 receipts;
   policy/capability-gated requirements, no client grades/mastery. Failed checkpoints
   drive corrective mentor practice; passing cannot bypass other approved memory policy
   requirements. Diagnostic data updates learning preferences through trusted evidence.
5. Active NSCT Part A: all ten programmes, 50–70 selectable practice count, equal marks,
   no negative marking, 120-minute server timer. Enforce course and joint cognitive/GA
   allocations with disclosed practice rounding and actual margins. Preserve a distinct
   historical 100-question weighted profile and configurable generic practice settings.
6. Part B: separate 30-minute prompt phase/100 marks, no invented combined/pass rule;
   trusted attempt-state AI denial across all provider/test/mentor/advice endpoints while
   writing. Browser cannot prove offline/locked-client security. Versioned task/rubric,
   exact quote evidence, two independently recorded evaluations, code-computed arithmetic,
   flags/disagreements/low confidence/borderline/human moderation and separate GA scope.
   AI-assisted evaluation is labelled and unavailable without a saved supported connection;
   synthetic fixtures support development under ADR-010. Real vendor proof stays unverified.
7. Accessible responsive exam/checkpoint/history/review/report UI, interruption/reload,
   keyboard/mobile/dark/axe; permission, race, private-key and prior-module regressions.
8. Full traceability/reports/resume state, reviewed commit/push, exact required CI and
   normal protected integration. No partial M05 completion tag or production claim.

## Practice rounding policy

practice-largest-remainder-v1 uses integer Hamilton allocation. Allocate total questions
between core/domain at 75/25, then equally within each section in source course order.
Allocate the six supported cognitive/GA matrix cells independently using source integer
percentages; tied remainders use source order. Derive cognitive/GA margins from those
cells; do not independently round the margins and imply all targets are exact. Return
actual counts and rational course targets. For 60 questions: core 45 (five courses 5,
five 4), domain 15 (each 5), joint cells 15/9/9/15/10/2. This is a practice policy, not an
official rounding rule. Exact 7.5% and25/3% per-course counts cannot all be integers in
50–70. Overall pass and combined Part A/B score remain null.

Assembly uses an integral capacity flow from course quotas to joint-cell quotas, then
private-seed question/option ordering. It rejects insufficient reviewed coverage without
partial output. No independent cell/course selection, silent omission, AI counting or
unreviewed fallback. The timed-practice service generates/stores a private random seed, persists public
paper and private keys separately and enforces ownership/deadlines/submission. Trusted
checkpoint, legacy mock and Part B policies remain separate work.


Publication checkpoint: question/rubric/bank persistence, safe metadata routes, exact
curriculum/rubric membership, duplicate-stem claims and atomic immutable UUID/audit gates
are implemented and tested. See ASSESSMENT_PUBLICATION and M05_PUBLICATION_CHECKS. A
complete question bank/publisher UI is not implied. Timed-practice issuance is described below; trusted checkpoint/mastery work remains.


Timed-practice checkpoint: owner-bound snapshot issuance, generic mixed-format and NSCT
Part A-only policy, saved answers/flags, server deadline/revision/UUID races, immutable
objective grading and post-submit review now exist (ASSESSMENT_ATTEMPTS). This does not
complete the trusted checkpoint/mastery, legacy100-question, Part B or exam UI scope. No
proactive background expiry worker was enabled; valid server access materializes expiry
using only accepted answers and the original deadline. Next steps retain the full plan.


Checkpoint grading core: prepareCheckpoint validates a verified curriculum publisher's
proposed requirements against the reviewed exact bank/source versions. Internal calculation
now enforces objective and every practical/criterion gate, strict evaluator attribution,
exact response/quote binding and pending/corrective outcomes (CHECKPOINT_GRADING).
No checkpoint publication/issuance API, evaluator orchestration, durable receipts, automatic
remediation or guided unlock is implemented by this core. Integrate those next; M03's
approved policy/revision/consistency requirements remain mandatory. No API key is needed
to continue development; real subjective model quality remains unverified under ADR-010.


Approved definitions checkpoint: protected immutable curriculum-publisher publication, audit/retry integrity and safe shared metadata/inspection now exist (CHECKPOINT_PUBLICATION). These persist requirements only; next implement protected owner issuance/timing, trusted evaluator/results and atomic M03 receipts. Full remedial/unlock/Part B/legacy/UI scope remains pending.


Owner-session checkpoint: approved source/memory-map/prerequisite validation, pinned public/private questions/rubrics, server deadlines, saved responses/flags and immutable objective submissions now exist (CHECKPOINT_SESSIONS). Practical evaluation/results, atomic M03 receipts and actual remediation/unlocks remain next. Existing practice is not promoted to trusted checkpoint evidence. Full legacy/Part B/UI/report scope remains pending.


## Final local integration — 2026-12-07

Items1–7 now have actual service/UI/storage and mapped acceptance in
ASSESSMENT_EVALUATION, NSCT_PROMPT_EXAMS and M05_FINAL_ENGINE_CHECKS.665 unique cases
passed (649 backend +16 Chromium), with final affected browser reruns and strict static/
security gates. Historical checkpoint notes above describe earlier partial delivery only.
Implementation3f9f7ab is published with matching remote tree and passing push/PR
CI47700277669/47700283033 (all649 backend and16 browser cases). Inspect current PR16
head/merge state and develop CI for subsequent documentation and integration. Live vendor/human calibration and
release closure are unexecuted; no M05 completion tag, main promotion or M06 progression
is implied. ADR-010 does not waive source requirements.
