# Current status — 2026-12-07

M05 local implementation and acceptance are complete and merged into develop. Its
release closure remains In Progress: ADR-010 defers live Claude/Gemini verification and
M04 closure, and the source human calibration pilot remains unexecuted. M00–M03 remain
verified Complete. Main/completion tags stay M03; no paid activation/deployment or M06 start.

Implemented: trusted practical/human evaluations; atomic M03 objective/practical/repeat-
revision receipts with stricter checkpoint gates; corrective mentor and approval-based
roadmap proposals; historical100 mocks with configurable practice penalties; diagnostics
and written-practice feedback; separate NSCT Part B writing/AI locks/two evaluations/private
moderation sampling/assessor review; question proposals/reports and accessible exam/history
UI. Code/evidence formatting is preserved. Publishers supply reviewed content; no synthetic
production bank is fabricated. ASSESSMENT_EVALUATION and NSCT_PROMPT_EXAMS define limits.

665 unique local cases passed:649 unit/API/Firebase cases and16 Chromium journeys. The
full16-journey regression passed; the final affected M05 journeys passed again after the
last UI changes. Global lines98.96% /branches96.33%; every new security/business module
exceeds90% branches. Builds, strict test typing, lint/format, foundation/guards/artifacts,
secrets and high-severity audit pass. Existing14 moderate tooling advisories and known
bundle/compiler warnings remain. Read M05_FINAL_ENGINE_CHECKS for exact run scope.

New canonical map-order digests apply only to new M05 records; existing attempt hashes
and opaque M03 map identifiers remain intact. Screenshots/logs use ignored synthetic QA
artifacts. No app/package edits during browser QA; private dev records/services preserved.

Implementation checkpoint3f9f7ab1abf545c91ee3274a1d28ae24e19454ac is published with
matching remote tree c8a5efc2a856f0f86e34a95c8ecd48c6608e7f32. Push CI47700277669
and PR CI47700283033 passed; CI reran all649 backend cases and16 browser journeys.
PR16 merged as48c2bf7ac8926faf7b501636a1ec698745016fd9; matching tested tree
885045fc8e05ec3938a1ec691105353de2e4f2bc and develop CI47881634695 passed all665 cases.
The milestone/05-calibration follow-up adds a dependency-free offline comparison tool,
anonymous worksheet and17 passing tool tests. It compares each judge/human pair against
source targets, rejects malformed/private-content input and never certifies authenticity
or closure. See ASSESSMENT_CALIBRATION and M05_CALIBRATION_TOOL_CHECKS. Inspect current
GitHub head/checks for this follow-up's protected integration; GitHub is authoritative.
Main/develop retain zero external approvals, admin enforcement and required foundation.
No M05 completion tag substitutes for live quality/human calibration or locked-client,
cloud/privacy/restore/load proof. Continue without requesting keys until the owner is ready.
