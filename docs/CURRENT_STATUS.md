# Current status — 2026-12-05

M00–M03 are Complete with verified CI, protected merges and remote annotated tags.
M04 is In Progress on milestone/04-ai-mentor; M05–M12 are Not Started.
No deployment or paid activation.

M04 local implementation passes 304 functional cases plus focused keyboard/visual checks:
five-stage mentor, consented private context, usage reservations, safe lesson UI and
formative checkpoint loop. Covered lines 99.42%/branches 97.05%; critical modules >=90%. Read
M04_IMPLEMENTATION_PLAN and milestone-reports/M04_MENTOR_REPORT.md. Real selected-provider
evaluation and protected release gates remain; no M04 completion tag.

M03 implements versioned owner learning maps, trusted internal graded receipts and a
full paginated evidence archive, separate confidence/study/mastery/estimated retention,
configurable publisher-approved mastery policy, source-preserving graph/list/details,
optional correction/deletion retaining grades, private JSON/SVG export and dashboard
next actions. The default policy is unapproved until an authorized publisher activates
an immutable version. Live assessment grading remains M05; mentor remains M04.

Acceptance passed 219 unit/integration cases plus eleven Chromium journeys (230 total),
with covered lines 99.41% and branches 97.12%; all critical memory modules exceed 90%
branches. Focused actual panning, safe text and readable dark details passed. Earlier
regressions, mobile/desktop/dark axe/overflow, type/lint/format/build/secrets and 30
negative integrity/privacy guards pass. Read MEMORY_MAP_ENGINE.md,
test-reports/M03_MEMORY_CHECKS.md and milestone-reports/M03_MEMORY_REPORT.md.

M03 release: b36c355244faba977eb032310a5cbb4181170e85, tested tree 59feadd2d3c77a9f4d67a04cbb09cc91490609a6.
Protected PRs #11/#12 merged; exact main CI 47432043549 passed. Annotated
milestone-03-complete object 5031093b72e1a01f9e2b5e80182d84c09cb4b6a5 peels to that main commit remotely.
Machine evidence: .project/verified-milestones.json. This subsequent documentation
checkpoint records external proof; verify its own publication/CI from current GitHub
metadata without embedding its own SHA. ADR-006 protections remain enforced.

M02 includes owner-selected encrypted provider/model connections, the source-backed NSCT
pattern (ADR-008), 40 courses/163 CLOs/778 outline segments and all ten programmes,
versioned generic curriculum publication, historical 149-topic curriculum and optional
preferences. Persisted manual/deterministic/AI/hybrid/template roadmaps support civil
calendars, prerequisites, constraints, approved revisions, all seven views and exports.
Roadmap completion remains self-reported study. AI roadmap advice uses explicit consent,
minimized context, strict output and quota/idempotency with synthetic HTTP validation;
real vendor/model compatibility is unverified. M00–M02 proofs remain in the machine record.

Next: verify the published M04 draft checkpoint’s exact CI and complete real-model
evaluation before protected release gates. Local acceptance is complete.
Diagnostics/actual attempts/grades remain M05, adaptive revision M06, broader admin UI
M09 and cloud readiness M11. Fourteen moderate development-tool findings, native-tool
compatibility and real cloud/vendor/performance/full-account-erasure gates remain visible
in KNOWN_ISSUES. Preserve user development emulators and logs; QA uses separate ports.

Emulator diagnosis: reproduced duplicate-launch port conflicts; the existing preview
suite remains healthy. Auth/API/Firestore/Storage synthetic operations and independent
Java 21 QA startup pass. See test-reports/EMULATOR_STARTUP_CHECKS.md. Use the already-running
local app; no restart/data reset is required. M04 draft PR 15 source CI is verified;
selected Claude/Gemini model evaluation remains pending.

## Dev startup repair — 2026-12-05

Reproduced duplicate web port 5173, misleading Express 5 listen success on API bind
failure, and native Node watcher assertion during controlled shutdown. Root dev now
checks ports before rebuilding, reuses a responding existing app, and fails clearly on
partial/foreign occupancy. API bind errors log sanitized PORT_IN_USE and exit one;
installed tsx replaces native watch without dependency changes. Fresh start, web/API/proxy
health, repeat without rebuild, invalid/partial configuration and clean shutdown pass.
Only confirmed owned web/API processes were restarted; emulators/accounts/keys preserved.
Current preview is http://127.0.0.1:5173 with log /tmp/competencyprep-dev-fixed-preview.log.
Read test-reports/DEV_STARTUP_CHECKS.md for regression evidence. Prior emulator checkpoint
ac41d6f exact push CI 47501745961 and PR CI 47501749756 passed; verify this repair's own
publication externally. Draft PR 15 and real Claude/Gemini evaluation remain pending;
no M04 release/tag or M05 work.

Post-repair full regression passed: 184 unit + 107 isolated Firebase integration + 13
Chromium = 304 unique cases, unchanged 99.42% line/97.05% branch coverage. Type/lint/
format/build, secret scan, foundation and 30 negative/private-artifact guards pass.


M04 provider preflight — 2026-12-05: reverified a0fef0e remote SHA and push CI
47505617066 / PR CI 47505620981, both successful. Compared current official Claude API
versioning/migration/retention and Gemini terms/Generate Content usage documentation with
the actual transport. Added a bounded nine-call first-batch plan and per-provider evidence
worksheet in PROVIDER_EVALUATION.md; this is preparation only. Exact saved models,
synthetic test-account identity and approved spend were requested and remain pending.
No private account lookup or live provider call; no M04 merge/tag or M05 work.


Owner direction (ADR-010): API keys and live-model evaluation are deferred. Continue to
M05 using synthetic providers after the normal protected M04 checkpoint merge and exact
develop CI verification. Do not request keys/budget now. M04 stays In Progress with no
completion tag; main remains the verified M03 release. Earlier live-key-before-M05
instructions are superseded by this explicit owner workflow exception. All assessment
features/security and eventual live-provider/production gates remain required.
