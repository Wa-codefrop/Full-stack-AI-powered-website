# Current status — 2026-12-02

M00 Complete. M01 Foundation and authentication — In Progress.
Branch: milestone/01-authentication. M01 implementation 87406a0 is published; push/PR CI passed (46861692916/46861726102).
Evidence-checkpoint CI, protected PR #5 integration/main promotion and tag are pending. Do not begin M02 or create a completion tag until every M01 gate passes.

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
