# M05 assessment report — initial core checkpoint

Status: In Progress, not a completed exam engine. ADR-010 explicitly permits development
while real Claude/Gemini evaluation and M04 release closure remain deferred. M00–M03
verified release tags remain unchanged; M04 has no completion tag. Protected PR 15 M04
checkpoint/develop 6ad3c84 CI 47523261139 passed before branching milestone/05-assessments.

Implemented strict public question/answer and subjective rubric contracts; private reviewed
key validation, safe DTOs and deterministic objective grading; source-backed NSCT integer
blueprints and capacity-flow paper assembly with seeded question/option ordering. The
practice rounding policy, exact targets and actual margins are explicit. No bank shortage
is hidden by dropping courses or weakening joint cognitive/GA targets. Part B remains
separate; no global pass mark/combined score is invented. No dependency installation.

50 new cases and 234 total unit/API cases pass. New-core branches 97.22%, lines 99.29%; all
critical modules exceed 90% branches. Type/lint/format/build passed. Full isolated regression passed 354 unique cases (341 backend + 13 Chromium); results
are recorded in test-reports/M05_ASSESSMENT_CHECKS.md. Original assertions/timeouts remain.
See ASSESSMENT_ENGINE.md and M05_IMPLEMENTATION_PLAN.md for implementation and boundaries.

Next: capability-gated immutable bank/rubric publication and atomic audit, then owner
attempt persistence/timers/submission/mastery, prompt-writing safeguards/evaluation and
accessible exam/history UI. Current core is internal only; no assessment route, complete
question bank, assessed mastery, live subjective grading, isolated code execution or cloud
readiness is claimed. No completion tag or promotion to main for this partial checkpoint.
Publication requires staged/secrets review, exact remote CI and a draft M05 PR.
