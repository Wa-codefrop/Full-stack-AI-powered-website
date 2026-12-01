# M00 — Discovery, architecture and planning

Status: **Implemented — Awaiting Verification**. Date: 2026-12-02.
Source/provenance and remote CI/merge gates remain open; milestone is not Complete.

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
No application bugs were testable. Open issue KI-002: official attachment absent and
direct HEC PDF/HTML retrieval unavailable; search-indexed official page supports the
list but does not provide the required source archive/terminology comparison.

## Acceptance criteria and evidence

| Gate | State |
|---|---|
| Project/Git/source inspection | Verified locally; new repo confirmed |
| Full source preserved and requirements assigned | Verified by static checker |
| System/data/API/security/worker/AI/analytics designs | Reviewed as design; runtime proof pending |
| Cost references and reproducible arithmetic | Verified locally (planning scope) |
| Agent memory/state/milestone definitions | Verified locally (planning scope) |
| Official syllabus read/archive/term comparison | Blocked: direct source unavailable |
| Local static and negative checks | Passed: static checks + 7 negative tests |
| Local commit and reviewed staged diff | Pending |
| Foundation remote SHA and CI | Pending |
| PR/merge where required | Pending |
| Annotated remote milestone-00-complete tag | Not created; gates unmet |

## Version control and continuation

Repository: https://github.com/Wa-codefrop/Full-stack-AI-powered-website.
Branch: milestone/00-architecture. Verified bootstrap commit:
59b98d0ce89c38a650e475ff00b6bb5fa1c9a162 (.gitignore on remote main, fetched locally).
Architecture commit: 0478460ce91887740ffa82e9c01502a4e8b8c3f4, tree verified locally and remote branch created.
Draft PR: https://github.com/Wa-codefrop/Full-stack-AI-powered-website/pull/2. Source gate: issue #1.
Verification artifacts/CI/final tag are pending; no completion claim. GitHub app writes now work; gh CLI remains unauthenticated.

Estimated current resource cost impact: $0 cloud/AI spend (no activation or API calls).
Future illustrative operating costs appear in COST_MANAGEMENT.md; they are not prices
offered to students or an approved budget. Known risks/limitations are in the risk and
issues registers. No screenshots: there is no UI to capture.

Next milestone: M01 Foundation and authentication, only after every M00 gate passes.
Recommended action: run checks, review/publish this foundation, retrieve/compare official
source, inspect CI/PR/merge, then create and verify the annotated completion tag.
