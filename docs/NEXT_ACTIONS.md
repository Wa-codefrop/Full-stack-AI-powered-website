# Next actions — 2026-12-04

M00/M01 are Complete. M02 local acceptance passes 193 functional cases; protected release gates remain.
No M03 implementation until M02 has verified protected integration and a remote tag.

| ID | Priority/status | Remaining acceptance |
|---|---|---|
| M02-SECURITY-TESTS | Local acceptance passed | 184 unit/integration + nine Chromium; desktop/mobile a11y, PDF/SVG and current-source drag/keyboard ordering pass |
| M02-DOCS | Local review | Full-brief traceability and continuation docs updated; finish visual/staged review before publication |
| M02-CLOSE | Pending | Review staged diff/secrets/private paths, commit/push, verify exact remote SHA and CI, ready PR #7, normal protected develop/main merges and main CI, annotated completion tag verified remotely |

Implemented scope/evidence: ROADMAP_ENGINE.md, M02_IMPLEMENTATION_PLAN.md and
M02_ROADMAP_ENGINE_CHECKS.md. Selected-provider AI advice is now wired and fixture-tested;
real vendor accounts remain unverified. Preview/rescheduling do not purchase new advice.
The current NSCT source is ADR-008; the legacy 53-day/100-question profile stays separate.
Actual diagnostics/assessment grading and failed-assessment integration remain M05;
mentor/private context M04; broader admin UI M09; cloud/IAM/deployment M11. No scope waiver.

Preserve development emulators/logs. QA uses firebase.qa.json on separate ports; install
pinned Chromium if its temporary cache is missing. Do not deploy or enable paid services.
