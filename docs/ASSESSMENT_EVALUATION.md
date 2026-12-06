# M05 assessment evaluation and learning evidence

Implementation: 2026-12-07. This document describes local code; acceptance and remote
closure evidence belong in M05_FINAL_ENGINE_CHECKS and the M05 milestone report.
ADR-010 continues to defer live provider quality/compatibility and M04 release closure.

Objective keys remain private until authoritative submission. Selected-provider judgments
never compare objective answers, set permissions, choose queries, execute code or supply
earned marks. The API computes objective exact-set grades and subjective weighted levels.
Programming and code-output responses remain text; no execution worker is enabled.

## Practical evaluation and memory

`checkpoint-evaluation.ts` loads the owner's validated submitted snapshot. A student may
request evaluation with `{aiConsent:true}` and a UUID; they cannot submit ratings or scores.
The selected saved connection supplies only the pinned question, rubric and exact response.
The model returns each criterion once, a level0–4, explanation and exact UTF-16 evidence
spans. Positive levels need nonblank quoted work. Hashes bind the whole untrimmed response,
question/rubric versions and immutable submission. Quote alignment is not semantic proof.

Verified `assessment:grade` human reviewers can inspect one specified owner's submitted
assessment and record human ratings. They cannot review their own work. Material reads
are audited and exclude personal notes, credentials, unrelated memory and conversations.
Generic operations/support capabilities grant no assessment-review access.

Final evaluation, result hash, objective/practical evidence receipts, topic state, graph
revision and memory history commit in one Firestore transaction. Any missing map, source
membership or prerequisite gate aborts all final-result/evidence writes. Pending work is
never interpreted as a zero or successful practical grade. Repeated UUIDs do not add
receipts. A separate final result does not rewrite the original objective submission.

`checkpoint-evidence-v1` records actual percentages with explicit `gateSatisfied` flags.
A stricter approved checkpoint threshold or failed individual rubric minimum can therefore
block mastery even when its numerical score exceeds the active memory threshold. M03
projection preserves that gate through later policy changes, counts failed gates against
consistency, and caps projected mastery; it does not falsify the raw grade. Existing trusted
evidence without the optional flag keeps its original meaning.

The first completed checkpoint supplies objective and practical components. A subsequent
independently submitted checkpoint for the same topic supplies scored revision equal to
the lower of those components (`checkpoint-repeat-minimum-v1`); its revision gate requires
the whole checkpoint to pass. This is an application practice policy, not an official NSCT
rule or spaced-repetition algorithm. Approved M03 policy, all required components,
consistency, misconceptions and current prerequisites still control guided unlocking.

Failed objective explanations and practical criterion feedback are preserved for review.
Corrective mentor links carry the exact map/topic. A trusted failed result can create a
`checkpoint-remediation-v1` roadmap proposal: 30 suggested practice minutes, the failed
course prioritized as weak, completed work/history retained, and original source coverage
preserved. The owner chooses a matching roadmap/resume date and must review/approve its
saved proposal before schedules change. This route never accepts client grades or makes
an extra AI request. Study completion remains self-reported.

## Other papers and diagnostic preferences

Submitted written practice (short answer, practical, programming or interview) can receive
labelled rubric feedback in a separate private `practiceEvaluations` record. A paper is
bounded to ten written responses; larger objective papers retain their own limits. Practice
does not create mastery receipts. Historical weighted mocks use exactly100 equal-mark
objective questions and the ten legacy course quotas, with an optional configurable practice
penalty (omitted remains zero for retry compatibility); the active NSCT count remains50–70.
Source/coverage errors reject the entire paper rather than silently dropping a subject.

Diagnostic mode issues objective questions only. Saving a completed diagnostic copies only
backend-derived course percentages and source/attempt references into the trusted diagnostic
part of learning preferences. Personal preferences stay editable; replacements preserve the
diagnostic field, which public preference inputs cannot set. The diagnostic receipt prevents
retries from overwriting a newer result. It never awards mastery.

History compares previous papers only when bank/version, mode, programme, count, duration
and penalty match. Random questions can differ, so score change is explicitly practice
feedback. Course/topic, cognitive and Part A GA percentages are separate from Part B GA
rubric attainment. No combined NSCT score or official overall pass is invented.

## AI and content controls

`ai/jobs.ts` enforces verified email, explicit endpoint consent, owner-only job/cache keys,
configuration fences, distributed leases and limits before provider egress. Limits are ten
jobs/owner/day and100 globally/day, at most three tries per job and ten provider calls/job.
Every call reserves UTF-8 prompt bytes plus6000 output tokens against daily200000 owner /
2000000 global conservative token budgets. Failures retain reservations. Payloads/results,
output tokens and45-second transport timeouts are bounded. Assessment calls request
temperature0; compatibility with an actual selected model remains unverified under ADR-010.

The same private AI-access document atomically fences outbound calls against prompt-writing
issuance. Connection probes, mentor, roadmap advice, assessment evaluations and publisher
draft generation use the gate. Leases outlive bounded transports and release in `finally`;
trusted deadlines end writing access restrictions even if the browser disappears.

Publisher draft generation validates count, question/option uniqueness, keys, provenance
and exact source membership. Returned proposals remain unreviewed; publishing still requires
explicit human review and the original immutable publication APIs. Neither generation nor
reports rewrite existing issued questions or scores. Owner reports must reference a question
actually issued to that owner. Publisher dispositions are revision-fenced and audited.

## Student and assessor interface

Assessments provides paper/checkpoint/prompt starts, instructions, countdowns, single-question
navigation, flags, bounded autosave, reload, authoritative submission, history, review,
revision advice, equivalent-paper comparison, question reports and consented evaluation.
Only server-accepted responses count at expiry. A disconnected browser cannot reset the
deadline or submit a late local edit. JSON-based publisher/assessor tools validate reviewed
versioned inputs; broader administration remains M10. No synthetic question is silently
installed as a production bank. Publishers must supply reviewed content for the chosen scope.

Human prompt moderation has a pending queue and audited submitted-work inspection. A
separate assessor records indicator evidence; the backend computes the adjudicated score
without erasing either AI run. See NSCT_PROMPT_EXAMS for source arithmetic and remaining
locked-client/calibration limits. These mechanisms are not production-readiness proof.


New final-result/task/writing integrity digests recursively sort map keys while preserving
array order and exact JSON-escaped UTF-16 response text. Existing attempt/M03 digests and
foreign identifiers are unchanged. This matches Firestore's documented sorted map storage;
see [Firebase supported data types](https://firebase.google.com/docs/firestore/manage-data/data-types).
Practical feedback exposes criterion levels, required minima, explanations and exact quotes;
Part B exposes both independent observations even after an adjudicated human result.
