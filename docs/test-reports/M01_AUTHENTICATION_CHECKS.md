# M01 authentication checks — 2026-12-02

Scope: local synthetic Firebase Auth/Firestore/Storage and Chromium. No production
records, credentials, real provider accounts, paid resources or deployment used.

## Environment and commands

Node 24.21.0, npm 11.19.0, OpenJDK 25, Python 3.14.4; Chromium installed by pinned
Playwright 1.65.2. TypeScript 6.0.3; exact npm lockfile. Local socket/API/browser checks
run outside the restricted network sandbox; sandbox EPERM is not an application failure.
`PLAYWRIGHT_BROWSERS_PATH=/tmp/competencyprep-playwright npm run test:emulators` starts
and cleans up its own demo emulators and stable API/Vite test servers.

| Check | Observed result |
|---|---|
| Strict typecheck, ESLint, Prettier, frontend/API/contracts build | Passed |
| Secretlint recommended rules | Passed, no findings |
| npm audit --audit-level=high | Passed: 0 high/critical, 14 moderate development-tooling findings |
| npm audit --omit=dev | Passed: 0 runtime dependency findings |
| Baseline policy unit suite | 16/16 passed before additional cases |
| Baseline real Firebase integration | 7/7 passed after dependency overrides |
| Baseline Chromium journeys | 3/3 passed after dependency overrides |
| Final expanded policy/schema/Firebase suite | 36/36 passed (27 unit + nine integration) |
| Final expanded Chromium journeys | 3/3 passed, including dark theme, global revocation and account switch |
| V8 API/contract coverage | 100% statements/lines/functions; 97.26% branches; configured 90% gates passed |
| Remote implementation CI | Push 46861692916 and PR 46861726102 passed at 87406a0 |
| Protected integration/promotion/tag | Pending; evidence checkpoint needs its own CI |

## Cases and observed corrections

API checks cover identity-derived ownership despite query/body injection, strict display-name
input, invalid bearer credentials, capability/email/recent-auth gates, bounded requests,
CORS, transactional quota denial and safe errors. Expanded cases cover dependency failure
fail-closed behavior, content-free structured logs and actual expired-token rejection.
Real integration exercises persistent distinct profiles, Admin capability claims, disabled
and revoked tokens, direct Firestore/Storage denial, and eight competing quota reservations.
The emulator can report transaction contention; SDK retries resolved it and exactly two
reservations succeeded under limit two. Emulator results do not prove deployed IAM/rules.

Browser baseline exercises registration, profile update/reload, verification, logout, invalid
login, password reset/new-password login, protected-route redirect, keyboard/mobile layout,
Google provider emulation and axe WCAG 2.0/2.1/2.2 AA checks. Expanded journey checks dark
mode, global revocation and a second user with no prior profile displayed. Local screenshots
.local/qa/m01-dashboard.png and m01-mobile-sign-in.png were visually inspected; files stay
ignored. Desktop 1280px and mobile 390px showed usable controls and no horizontal overflow.
Automated axe plus these checks do not constitute full WCAG conformance or screen-reader QA.

Initial E2E failed while concurrent source edits restarted the watched API; the stable
start:api command and unchanged sources during tests fixed that run. A separate default
origin mismatch was corrected to 127.0.0.1 consistently. Password reset now captures form
data before awaiting Firebase, avoiding React's cleared event.currentTarget. Session-storage
initialization failure shows a recoverable page instead of an indefinite loading state.

Measured coverage initially failed the configured 90% function/branch gates (89.28%/87.67%).
Thresholds were retained; added meaningful missing schema/error/identity tests. Final combined results: 36 tests passed; 100% statements, lines and functions; 97.26%
branches overall. API app/config/contracts are 100% branches; Firebase adapter is 90%.
No coverage ignore comments or lowered thresholds were introduced.
Coverage scope is API app/config/Firebase adapters and shared contracts; server process
startup and browser components are exercised separately and are not included in that metric.

## Limitations and release gates

Real Google OAuth, email delivery/template domains, cloud project/ADC/IAM, deployed rules,
cloud packaging, native builds, performance/load, full screen-reader/browser matrix,
backup/restore, monitoring and production readiness are unverified. The build warns about
an uncompressed JS chunk >500 KiB; actual main gzip is about 164.5 KiB, below the planning
300 KiB target. This is a bundle measurement, not a mobile LCP result. KI-011–KI-013 track
moderate CLI audit debt, tar/native API compatibility and cloud provider verification.

## Published implementation evidence

Local and remote milestone/01-authentication matched
87406a04ea9118c83c6f88ec45a57e29926edc88, tree
9a3b6e4b72183074d8635b6aeba64d55a98bbeba. Both
[push CI](https://github.com/Wa-codefrop/Full-stack-AI-powered-website/actions/runs/46861692916)
and [PR CI](https://github.com/Wa-codefrop/Full-stack-AI-powered-website/actions/runs/46861726102)
completed successfully, including fresh npm ci, Java 21 emulators and Chromium.
[PR #5](https://github.com/Wa-codefrop/Full-stack-AI-powered-website/pull/5) targets
protected develop. This subsequent evidence commit is not self-certified; check its
own exact-head CI before merge. Integrity checker: 2,342 checks and all 15 guards passed.
