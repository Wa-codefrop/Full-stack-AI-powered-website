# Current status — 2026-12-05

M05 is In Progress on milestone/05-assessments. M00–M03 remain verified Complete; M04
implementation is on develop with live-model verification/closure owner-deferred under
ADR-010. Main and completion tags remain M03. No M04/M05 completion tag or deployment.

M05 core and persistent publication are implemented: strict versioned questions/rubrics,
private reviewed key storage and deterministic objective scoring, NSCT integer blueprint/
capacity-aware paper assembly, capability-gated immutable bank/rubric/question publication,
atomic audit/UUID/stem claims and metadata-only read APIs. See ASSESSMENT_ENGINE,
ASSESSMENT_PUBLICATION and M05_IMPLEMENTATION_PLAN. No authored complete bank is claimed.

Local acceptance: 398 unique functional cases (254 unit  + 131 Firebase integration  + 13
Chromium). Overall lines 99.42% / branches 97.12%; new publication policy/service/routes/
contracts 100%, repository 95.91% branches. Type/lint/format/build and strict additional test
typing pass. M05_PUBLICATION_CHECKS records exact run scope and remaining gates.

Next: publish this reviewed checkpoint/exact CI, then owner-bound version-pinned attempts,
server deadlines/expiry/submission races, assessed memory/mastery, Part B safeguards and
exam/history UI. Publication alone cannot award mastery or enforce a timer. No subjective
grader, Part B AI lock, code execution or publisher UI exists yet. Real AI testing remains
deferred; do not request keys to continue coding.

Prior M05 core 57c5946 remote SHA and push CI 47524229847 / PR CI 47524300271 passed;
draft PR 16 is open. Current checkpoint needs external exact CI proof. Protected M04 PR 15 /
develop 6ad3c84 CI 47523261139 passed. Keep development preview 5173/API 3001 and emulators
9099/8080/9199/data intact. QA owns separate ports. Source index exemptions are not a
cloud deployment. Known tooling/cloud/privacy/backup/performance gates remain visible.
