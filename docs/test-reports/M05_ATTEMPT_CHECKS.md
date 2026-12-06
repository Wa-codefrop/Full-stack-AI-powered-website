# M05 timed practice attempt checks — 2026-12-05

Status: local acceptance and publication passed. Timed-practice commit 3fcd0ed matches
the remote/tree; exact push CI 47614611503 and PR CI 47614614369 succeeded.
No M05 completion claim. Live-provider verification remains owner-deferred (ADR-010).

Final isolated Java 21 acceptance passes 446 unique cases: 274 unit + 159 Firebase
integration + 13 existing Chromium journeys. This adds 48 cases (20 unit + 28 integration)
to the previous publication checkpoint. Coverage is 98.92% statements, 96.69% branches, 98.49% functions and 99.21%
lines; the existing 90% gates remain unchanged. New module lines/branches: paper 100/100,
policy 100/100, repository 95.59/91.91, routes 100/100, service 100/96.66 and contracts
100/100. Cases are counted once, not per run.

An earlier full run passed 431 backend cases and all 13 existing Chromium journeys.
Meaningful real-database interleaving/source-integrity tests were then added, followed by
a same-version curriculum/topic integrity guard. Final backend acceptance passed after
that guard. During its accompanying browser run, 11 journeys passed and two could not
load registration. Retained traces show Chromium ERR_NETWORK_CHANGED across localhost
application modules, producing the bootstrap fallback before form rendering. A fresh
full browser rerun passed all 13 journeys (4.5 minutes), exit zero. No assertions, timeouts
or thresholds were relaxed;
no app/package files were edited during browser QA.

New tests exercise create/schema bounds, unknown/protected fields, answer types/IDs,
selections/flags, canonical UUID retry content and exact written evidence. Actual Firebase
identities and isolated Firestore verify verified-email creation, two-owner/privileged
isolation, idempotent issuance and mutation, one active attempt, quotas/update/byte bounds,
fixed server deadlines, revision conflicts and saved answer/flag reload. No private keys,
explanations, curator identities, seed or integrity hashes appear in an active attempt.
History summaries/cursors stay owner-bound and omit question material.

Manual final edits/submit and exact retries produce one immutable result; signed objective
marks and course/topic counts are deterministic. Subjective work stays pending and never
awards mastery. Deadline reads, history and late saves/submission finalize only the accepted
saved responses; a rejected late save still commits expiry. Automatic/manual finalization,
concurrent saves, concurrent create UUIDs and controlled lookup/active-pointer interleaving
are tested across independent repository/service instances using real database transactions.

Issued source/key snapshots remain usable after publication records disappear. Corrupt
quotas/pointers, immutable fields, private keys, results, orphan records and wrong source
catalogue data fail closed. Direct Firestore reads/writes to attempt/key/result/operation/
quota records are denied to anonymous clients, the owner and signed assessment publishers.
A synthetic complete 60-question NSCT CS bank proves the source-bound 120-minute/no-penalty
policy and all 13 course counts; missing programme coverage fails 422 without relaxation.
Fixtures are authored practice, not official questions or real student/provider data.

Initial development findings: strict typing exposed a widened grading-outcome return type
and a backend Identity import in tests; explicit types/import corrected. Vitest's each table
flattened one-element arrays; explicit selection objects fixed the fixture, no expectation
was relaxed. Creation interleaving now rechecks the winner before treating it as another
active attempt. The first functional pass had 85.18% service branches; deterministic real-
database replay/source-integrity cases were added rather than lowering the 90% threshold.

Type/lint/format/build and strict extra test typing pass. Foundation (3,865 assertions),
28 negative guards, two tracked-artifact guards,
tracked-file policy and secret scanning pass. The high-severity dependency gate passes;
14 existing moderate tooling findings remain, with no dependency/lockfile change. Build
retains known compiler/chunk warnings:
main 695.92 kB raw/205.91 kB gzip; no production performance/LCP claim. Existing development
services/data are preserved; QA owns separate ports and synthetic fixtures only.
No dependency, provider key/call, paid activation, deployment or background scheduler.

Not implemented/proven: exam/countdown UI, trusted checkpoint/practical/mastery receipts,
legacy 100-question attempts, full Part B writing/AI denial/evaluation/moderation, performance/
cloud readiness or actual model quality. Expiry is enforced/materialized on valid server
interactions, with submittedAt pinned to the deadline; no proactive offline worker is claimed.
Public preview, API/proxy health and all five runtime attempt operations passed; QA
services shut down while the original development services remained healthy. Local logs
remain ignored under /tmp/competencyprep-m05-attempt-*.
