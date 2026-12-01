# M00 — Discovery, architecture and planning

Status: **Complete**. Date: 2026-12-02.
Supplied-source and repository-policy gates are verified; integration/CI/tag gates remain open. Milestone is not Complete.

## Objectives and implementation

Inspect repository and request; preserve full scope; design the educational MVP and
extensions; create security, data, API, storage/worker, AI/graph, analytics/lead,
cost, testing and continuation foundations before application code.

The workspace was new: no application files/history. Created milestone/00-architecture,
source brief/checksum, provisional 10-area/149-topic curriculum and 53-day template,
207-row requirement register/matrix, 41 entity definitions, 80 API policies, five ADRs,
threat/risk/retention plans, cost arithmetic, milestone gates, documentation memory and
static integrity checks. Full scope remains in the source request and traceability.

Files created: root README/AGENTS/CHANGELOG/.gitignore/.env.example; .project/state.json;
docs/*.md, docs/source/*, docs/contracts/*, docs/decisions/*; data/curricula/*;
scripts/verify_foundation.py and scripts/test_foundation_guards.py; CI workflow.
Files modified: no pre-existing application files. No dependencies added or removed.
Database/API changes: design artifacts only; no deployed collections, rules or endpoints.
Features completed: planning/continuation artifacts, not student product functionality.

## Decisions and security

See ADR-001–005: modular API-mediated monorepo; deterministic scheduling/objective
grading and evidence; isolated file worker; versioned source provenance; private AI
context/atomic quotas. Requested stack retained. No paid activation or deployment.
Ignore rules exclude credentials/private data. Narrow static secret-pattern scan is
planned locally; it is not a complete security scanner or vulnerability assessment.

## Verification

Tests executed: static foundation checker (initial 1,721/1,721 assertions passed),
7 negative guard tests (7 passed), official action SHA check and bootstrap Git fetch.
Failures: zero in executed local tests. Evidence: docs/test-reports/M00_FOUNDATION_CHECKS.md.
Tests not executed: application unit/integration/E2E, emulators/rules, type/lint/build,
coverage, accessibility, AI/worker isolation, dependency scan, backup restoration,
staging/production. No application/dependencies/cloud deployment exist to exercise.
Manual review checks design consistency and known limitations, not runtime security.

Bugs discovered/resolved: initial topic-count prose corrected to actual 149; initial
GitHub 404/403 resolved after owner made repository public/configured connector.
No application bugs were testable. KI-002 is resolved for supplied-source review: user
provided the five-page scan, all pages read visually, original hash/local archive verified,
and all 149 topics/weights mapped with source terms/pages. Independent authenticity is
not claimed. Source-review evidence: docs/test-reports/M00_HEC_SOURCE_REVIEW.md.

## Acceptance criteria and evidence

| Gate | State |
|---|---|
| Project/Git/source inspection | Verified locally; new repo confirmed |
| Full source preserved and requirements assigned | Verified by static checker |
| System/data/API/security/worker/AI/analytics designs | Reviewed as design; runtime proof pending |
| Cost references and reproducible arithmetic | Verified locally (planning scope) |
| Agent memory/state/milestone definitions | Verified locally (planning scope) |
| Supplied syllabus read/archive/term comparison | Verified against user-supplied five-page scan; see source manifest/comparison |
| Local static and negative checks | Passed: source-update static checks + all 13 negative tests |
| Local commit and reviewed staged diff | Verified: architecture 0478460 + tests/memory aae2139 |
| Foundation remote SHA and CI | Verified at aae2139; push and PR runs passed |
| PR/merge where required | ADR-006 resolves external review gate; final CI/protected merges pending |
| Annotated remote milestone-00-complete tag | Not created; gates unmet |

## Version control and continuation

Repository: https://github.com/Wa-codefrop/Full-stack-AI-powered-website.
Branch: milestone/00-architecture. Verified bootstrap commit:
59b98d0ce89c38a650e475ff00b6bb5fa1c9a162 (.gitignore on remote main, fetched locally).
Architecture commit: 0478460ce91887740ffa82e9c01502a4e8b8c3f4, tree verified locally and remote branch created.
Draft PR: https://github.com/Wa-codefrop/Full-stack-AI-powered-website/pull/2. Source gate: issue #1.
Verification commit: aae2139ff4139cbf34171d37ce74287f44e0f7c5, fetched and matched against remote with a clean tree.
CI: [PR run 46730033199](https://github.com/Wa-codefrop/Full-stack-AI-powered-website/actions/runs/46730033199) and push run 46730029411 passed.
Repository policy verified: both branches protected, foundation required for everyone;
additional settings owner-confirmed (KI-008 resolved). Protected merge/tag gates remain open. Supplied source comparison has been verified; publication verified at 9678b493cbdf8486c99e1e16a20b54b95ffa76eb; push/PR CI
46738447513/46738466159 passed and issue #1 is closed. This evidence-update commit records prior verified SHAs/checks. GitHub app writes now work; gh CLI remains unauthenticated.

Estimated current resource cost impact: $0 cloud/AI spend (no activation or API calls).
Future illustrative operating costs appear in COST_MANAGEMENT.md; they are not prices
offered to students or an approved budget. Known risks/limitations are in the risk and
issues registers. No screenshots: there is no UI to capture.

Next milestone: M01 Foundation and authentication, only after every M00 gate passes.
Branch metadata now reports main/develop protected and foundation enforced for everyone.
See docs/test-reports/M00_REPOSITORY_POLICY.md. Local gh authentication is needed for
annotated-tag publication because the connector has no tag-create operation (KI-009).
Earlier foundation was merged separately into main via PR #3 (a4932fb); preserve it.
Closure/integration head 7b708be passed push/PR CI (46741123215/46741135120).
Normal merge attempt was rejected with 405 requiring one approving write-access review;
no merge or bypass occurred. Recommended action: independent collaborator approves
latest PR #2, then recheck CI and merge through policy; publish/verify annotated tag
after owner CLI login. KI-009 and KI-010 remain external completion blockers.

Owner approved ADR-006: required approvals changed 1→0 on main/develop; full protection
records verified otherwise identical. Local CLI authentication works; KI-009/KI-010
resolved. Final ordinary protected merges/CI and annotated remote tag remain pending.

## Authoritative completion evidence (subsequent checkpoint)

All applicable M00 planning/source/security/continuity gates verified. Protected PR #2
merged into develop (14f85f356f32b7216b67f0a3764cb34fd59704a9); PR #4 promoted to main
(45950981b846ae6bdbb74bf611878b16db900a83). Main CI run 46745254883 succeeded and
its tree matched tested contents. Annotated milestone-00-complete tag object
893dbccace5838b85cb05199c0c5e1bbf9f0403b published; remote peeled commit matches
45950981b846ae6bdbb74bf611878b16db900a83. Verification record: .project/verified-milestones.json.
Earlier pending/blocker paragraphs document chronology and are superseded by this
completion evidence. No runtime app/security/provider/emulator/build result is claimed.
Next: M01 foundation/authentication, requiring its own complete acceptance gates.
