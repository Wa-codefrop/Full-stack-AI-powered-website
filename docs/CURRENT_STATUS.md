# Current status — 2026-12-02

M00 and M01 Complete. M02 Curriculum and roadmaps — In Progress.
Branch: milestone/02-roadmaps, created from verified develop and fast-forwarded to the
M01 stable release. Owner-requested provider-neutral AI connection settings are now
implemented and locally verified, along with the new source-backed Test pattern reference.
Curriculum import/browser and editable preferences are now implemented locally. Roadmap runtime remains pending.

M01 protected PR #5 integrated develop (e7d44b9); PR #6 promoted to main
028b59548d40378aaa7091088bbce0ed9afc73a2. Main CI 46864098612 passed; exact tree
matched tested checkpoint 210f6eb (a9a5b3a349cdcc8dfe3d947306461540ae111242).
Annotated milestone-01-complete remotely verified: object
0b03bf0c53a853dee3b86ccba581d9f073be2b1c peels to that main commit.
Machine evidence is .project/verified-milestones.json.

React/TypeScript/Vite UI, shared Zod contracts and Express/Firebase Admin API now exist.
Local registration/login/Google popup/logout/email verification/password recovery,
protected routes, profile persistence and session revocation work against demo emulators.
The dashboard shows real account state with an honest empty study-activity state.
Backend tokens are checked for revocation, owners derive from identity, capability checks
are server-side, Firestore/Storage browser access is denied, and quotas are transactional.

Executed: strict type/lint/format/build and secret scan passed; 27 API/schema unit cases,
nine real-emulator integration cases and three expanded browser journeys passed. V8
API/contract coverage: 100% lines/statements/functions and 97.26% branches. See
test-reports/M01_AUTHENTICATION_CHECKS.md for scope and limitations.
Audit: zero high/critical and 14 moderate dev-tooling findings. KI-011/KI-012 record
moderate findings and tar/native-tooling compatibility limits; KI-013 records unverified
real cloud OAuth/email/IAM. No real student data, cloud deployment or paid activation.

M00 completion evidence remains .project/verified-milestones.json: main merge
45950981b846ae6bdbb74bf611878b16db900a83, successful run 46745254883, annotated
milestone-00-complete object 893dbccace5838b85cb05199c0c5e1bbf9f0403b verified remotely.
Protected PRs, required foundation CI and admin enforcement remain under ADR-006 with
zero external approvals. gh/native Git work outside the restricted network sandbox.

Current M02 checkpoint: /settings/ai supports provider/model selection, encrypted per-user
API key save/update/delete and bounded connection tests. Native OpenAI/Gemini/Anthropic,
plus OpenAI-compatible services (presets OpenRouter/Groq, operator-configurable others).
ADR-007 records the owner's change from Gemini-only design. 47 unit + 11 Firebase
integration + four browser cases passed; covered backend/contracts have 100% lines/
functions and 94.3% branches. Real vendor-account validation remains unverified; QA used
only a local synthetic provider. Publication/CI for this checkpoint is pending. No M02 tag.

## Supplied NSCT framework update

Owner selected the new 76-page framework as active test-pattern authority (ADR-008).
Active data/exams profile is framework-v1: 150 minutes, Part A 120 with approximately
50–70 single-best-answer MCQs, no negative marking, 75/25 common/domain sections;
Part B 30-minute prompt writing, 100 marks separately. All ten programme course lists,
cognitive/GA matrix and rubric policies are transcribed with page references. Overall
pass, combined scoring, exact question count and exact dates are not invented. Historical
brief/149-topic snapshots remain unchanged; full new CLO/topic import is still pending.

Authenticated /exam-pattern and /api/v1/exam-frameworks/active expose a validated reference,
not an exam attempt/assembler/grader. Full local regression passed: 65 unit + 11 Firebase
integration + five Chromium journeys; covered API/contracts 100% lines/functions and
95.02% branches. 24 negative guards passed. Framework/reference commit 0441338 is published; exact remote SHA matched and
push/PR CI 46873821586/46873827667 passed. Prior AI checkpoint 8df0834 passed push 46870357492 and PR 46870551267.
Draft PR #7 is open; M02 remains partial and has no completion tag.

The subsequent evidence checkpoint records that verified application commit without
self-embedding its own SHA. Check current Git metadata/CI for the evidence checkpoint.
All remaining M02 roadmap/onboarding/CLO import tasks retain their incomplete status.

## Curriculum and preferences checkpoint — 2026-12-02

Implemented immutable source-backed curriculum browser/API (40 courses, 163 CLOs,
778 outline segments), preserved legacy snapshots and a conservative 149-ID crosswalk.
Optional preferences now persist per owner with transactional revisions, skip/edit/remove,
and dashboard next action. Generic curriculum publication requires a verified signed
capability, immutable version and atomic audit; no source authenticity is invented.
All 113 unit/integration cases and six Chromium journeys pass, including desktop/mobile
axe; covered API/contracts have 100% lines/functions and 96.09% branches. Twenty-eight
negative guards pass. See CURRICULUM_AND_PREFERENCES and the M02_CURRICULUM_PREFERENCES
test report for actual scope/limits. Full roadmap modes/scheduler/persistence/views/exports
and approved rescheduling remain required. Diagnostics depend on M05. No M02 tag/M03.
Prior e2d3333 push/PR CI 46874413282/46874424935 verified; this checkpoint requires
its own exact-head publication/CI. No deployment, real vendor request or paid activation.
