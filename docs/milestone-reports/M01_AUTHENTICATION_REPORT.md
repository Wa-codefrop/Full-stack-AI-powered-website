# M01 foundation and authentication report

Status: Complete. Local checks, exact-head CI, protected develop/main merges and an
annotated remote milestone-01-complete tag are verified. Completion covers the local
M01 foundation; real cloud/provider/native limitations below remain explicit.
No deployment or paid resource activation occurred.

## Delivered implementation

- npm-workspaces React/TypeScript/Vite frontend, Express/TypeScript API and strict shared
  Zod profile schemas; pinned reviewed stack, disabled install hooks and environment guards.
- Firebase email registration/login, Google provider flow, logout, email verification,
  password recovery, browser session persistence and protected React routes.
- Owner-scoped Firestore profile get/update, identity-derived email/verification,
  recent-auth refresh-session revocation, verified-email and signed-capability API policies.
- Central safe JSON errors, server request IDs/no-store, Helmet/CORS/body/time bounds,
  content-free structured logs, shared atomic rate windows and revocation audit metadata.
- Denied browser Firestore/Storage rules with real emulator tests; responsive account and
  dashboard foundations with working theme controls, empty states and keyboard focus.
- Read-only pinned GitHub Actions quality/security/emulator/browser workflow; no deploy jobs.

Only /health, /openapi.json, /me, /auth/verified, /auth/revoke-sessions and /admin/health
are implemented under /api/v1 (GET/PATCH /me). The admin health route proves a policy
boundary and exposes no records. Future learning/AI/file/admin product modules are absent.
Full brief scope remains mapped and is not reduced to this foundation.

## Evidence and remaining gates

See [authentication test report](../test-reports/M01_AUTHENTICATION_CHECKS.md),
[package review](../contracts/m01-package-review.json), [API documentation](../API_DOCUMENTATION.md)
and [environment setup](../ENVIRONMENT_SETUP.md). Final local suite: 27 unit, nine Firebase integration and three browser cases passed; strict type/lint/format/build and secret checks
passed. V8 security/contract coverage passed all 90% gates: 100% lines/statements/functions,
97.26% branches (Firebase adapter 90%, app/config/contracts 100%). npm audit has no high/critical
findings and 14 moderate CLI-tooling findings. Native tar/node-gyp stream compatibility
and real cloud/provider setup remain explicitly unverified (KI-011–KI-013).

Completion requires reviewing the staged diff/secrets, an ordinary feature-branch commit
and exact-SHA verified push, successful required CI, normal protected develop/main PRs,
successful merge CI and an annotated remotely verified tag. ADR-006 zero external approvals
applies; other protections remain enforced. No independent approval is fabricated.
The next evidence checkpoint must record actual remote results before declaring Complete.

Implementation 87406a04ea9118c83c6f88ec45a57e29926edc88 is published with successful push
46861692916 and PR 46861726102 runs. PR #5 targets protected develop. The subsequent
verification-evidence checkpoint must pass its own CI; integration/promotion/tag remain
open. See test report for canonical links and tested-tree evidence.

## Verified completion

Protected PR #5 merged develop at e7d44b9b6a7f0295289d17dc972f46298bdcc101;
develop CI 46863596625 passed. Protected promotion PR #6 merged main at
028b59548d40378aaa7091088bbce0ed9afc73a2; main CI 46864098612 passed. Main tree
a9a5b3a349cdcc8dfe3d947306461540ae111242 exactly matched the tested evidence checkpoint.
Annotated milestone-01-complete was pushed and checked with remote ls-remote:
tag object 0b03bf0c53a853dee3b86ccba581d9f073be2b1c peels to that main commit.
.project/verified-milestones.json records the canonical evidence. Earlier pending-gate
paragraphs document the previous checkpoint; this verified completion supersedes them.
M02 may now start; all remaining full-brief requirements remain mapped.
