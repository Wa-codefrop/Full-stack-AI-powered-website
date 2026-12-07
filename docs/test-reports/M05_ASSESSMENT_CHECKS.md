# M05 assessment checks — 2026-12-05

Status: internal core and complete isolated Firebase/browser regression passed.
M05 is In Progress; no completion tag. ADR-010 retains unexecuted live AI verification.

50 new unit cases cover public/private DTO separation and copy isolation, single/scenario/
code-output/debugging/true-false/exact-set multi-select grading, unanswered/configurable
negative penalties, malformed/privileged answers, key integrity, duplicate options/prompts/
versions, draft rejection and strict complete subjective rubric definitions. Source-backed
blueprints test all 210 count/programme combinations without counting them as210 cases.
Tests verify golden 60-question allocations, input bounds, full course/cell coverage,
source-order ties and disclosed practice rounding/separate Part B/unknown pass rules.

Assembly tests verify both course and joint-cell quotas, unique questions, no keys/
explanations/reviewer/seed in public paper, unchanged input bank, deterministic replay/
input-order independence, different private seeds, invalid/insufficient capacity and
residual-flow reassignment when a later course has only one usable cell.

Focused new-core coverage: 99.29% lines, 97.22% branches, 100% functions. API core modules
have 100% lines, 98.24% branches; assembler 94.11% branches, public contracts 93.33% branches.
Original 90% thresholds retained. Whole unit/API suite 234/234 passes. Typecheck, lint,
format and build pass. Complete Java 21 isolated regression passed: 341 backend (234 unit + 107 Firebase
integration) and 13 Chromium journeys = 354 unique functional cases. Overall lines 99.41%,
branches 97.06%, functions 98.45%, statements 99.23%. New-module thresholds remain 90%.

Initial checks found an existing programmeSchema export collision and negative zero for
zero wrong-answer penalty. Reused the existing programme schema and normalized zero;
unchanged assertions then passed. No failures or thresholds were hidden. Source review
also clarified that the first reroute fixture did not force residual reassignment; the
fixture now constrains the last course after earlier courses consume its only cell.

These tests prove pure internal business logic, not HTTP authorization, persistent
version immutability, attempt timers/races, mastery integration, a real published bank,
Part B AI denial/evaluation or exam UI. Those remain explicit M05 implementation tasks.
No API key/live provider was needed. Existing emulators and private records preserved.
Build retains known chunk/compiler warnings: main 689.87kB raw / 204.48kB gzip. No production
performance result. Local logs are ignored /tmp/competencyprep-m05-*; no raw private logs
or synthetic answer keys were added outside test source. No paid activation/deployment.
