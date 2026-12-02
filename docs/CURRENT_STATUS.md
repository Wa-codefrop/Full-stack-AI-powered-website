# Current status — 2026-12-02

M00 and M01 Complete. M02 Curriculum and roadmaps — In Progress (planning only).
Branch: milestone/02-roadmaps, created from verified develop and fast-forwarded to the
M01 stable release. No M02 application feature is implemented yet.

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
