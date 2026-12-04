# Current status — 2026-12-04

M00–M02 are Complete. M03 student memory map and learning progress is In Progress on
milestone/03-memory-map. M04–M12 are Not Started. No deployment or paid activation.

M03 local implementation includes versioned owner memory, trusted scored receipts,
separate confidence/study/mastery/retention, policy approval, graph/list/details, optional
correction/deletion and private exports. Full local acceptance passed 230 cases (219 backend + eleven Chromium journeys);
covered lines 99.41%/branches 97.12%. Protected release gates remain. Read MEMORY_MAP_ENGINE.md, M03_MEMORY_CHECKS
and the M03 report for current scope/remaining gates. No M03 completion tag.

Implemented M02: provider/model connections with encrypted owner credentials (ADR-007),
active NSCT pattern reference (ADR-008), all 40 courses/163 CLOs/778 outline segments,
immutable generic publication, historical 149-topic runtime profile and conservative
crosswalk, optional editable preferences, and owner-persisted study roadmaps.

Roadmaps support deterministic/manual/AI/hybrid/historical-template modes, civil calendars,
rest/budgets/commitments, prerequisites, explicit exclusions, priorities/weak-area time,
custom tasks and infeasibility reports. Revisioned proposals require approval; completed
work/history persist. Seven views, countdown, drag/keyboard ordering, print/save PDF,
escaped SVG export and dashboard next actions are implemented. Checklist completion is
self-reported study, never assessed mastery. Read ROADMAP_ENGINE.md for exact behavior.

AI/hybrid creation now calls the saved provider through bounded transport with verified
email, plan-specific consent, minimized context, strict output and transactional quota/
idempotency. Tests use synthetic adapters/HTTP fixtures only; no real vendor account
validation or universal-model compatibility is claimed. Rescheduling reuses saved advice.

Latest acceptance: 184 unit/integration cases plus nine Chromium journeys (193 total),
99.89% lines and 97.52% branches for covered API/contracts; 90% thresholds retained.
Desktop/mobile axe and overflow, drag/keyboard ordering, PDF and SVG checks pass.
The quota-contention/proposal-feedback fixes pass the fresh-emulator browser run.
The current detailed report is test-reports/M02_ROADMAP_ENGINE_CHECKS.md. Do not infer
remote success from local passing runs or create a partial M02 completion tag.

Latest verified M02 release: 59dda292325d5c49c67078a352439d4fe0d59ca6, main CI 47367205582 passed.
Protected PRs #7/#8 merged; tested tree 1e8c8e3e0113e2a17f1a00d12f519d30ccdaa99e matched exactly.
Annotated milestone-02-complete object 3c4c2f4e0e01470390788fa23a74ec11e952103e peels to that
main commit remotely. Machine proof is .project/verified-milestones.json. This subsequent
documentation checkpoint records external evidence without embedding its own SHA.
Normal protected PRs/foundation CI/admin enforcement and zero external approvals remain
under ADR-006. No force push, bypass or fabricated independent approval.

M01 stable main: 028b59548d40378aaa7091088bbce0ed9afc73a2; CI 46864098612 passed;
annotated milestone-01-complete object 0b03bf0c53a853dee3b86ccba581d9f073be2b1c is
remotely verified. M00/M01 machine evidence: .project/verified-milestones.json.

Diagnostics, actual attempts/grades/failed-assessment triggers remain M05; mentor/private
retrieval remains M04, broader admin UI M09 and cloud readiness M11. Fourteen moderate
development-tool findings, native-tool compatibility and cloud/vendor proof remain visible
in KNOWN_ISSUES. QA uses separate ports from development; preserve user services/logs.
