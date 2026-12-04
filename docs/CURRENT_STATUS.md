# Current status — 2026-12-04

M00/M01 Complete. M02 Curriculum and roadmaps is In Progress: local acceptance
passed; protected publication/CI/merge/tag gates remain.
M03–M12 are Not Started. Branch: milestone/02-roadmaps. No deployment or paid activation.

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

Latest published checkpoint: 87800d3ad1c94ca4d1b39d1435bcfbb8eb4a73f4; exact remote SHA
and push 47125410233 / PR 47125426171 CI verified. New roadmap work is currently local.
Draft PR #7 targets develop. Use normal protected merges with foundation CI and admin
enforcement under ADR-006; zero external approvals are owner-authorized. main/develop
protection must be rechecked before merge. No force push or independent approval fiction.

M01 stable main: 028b59548d40378aaa7091088bbce0ed9afc73a2; CI 46864098612 passed;
annotated milestone-01-complete object 0b03bf0c53a853dee3b86ccba581d9f073be2b1c is
remotely verified. M00/M01 machine evidence: .project/verified-milestones.json.

Diagnostics, actual attempts/grades/failed-assessment triggers remain M05; mentor/private
retrieval remains M04, broader admin UI M09 and cloud readiness M11. Fourteen moderate
development-tool findings, native-tool compatibility and cloud/vendor proof remain visible
in KNOWN_ISSUES. QA uses separate ports from development; preserve user services/logs.
