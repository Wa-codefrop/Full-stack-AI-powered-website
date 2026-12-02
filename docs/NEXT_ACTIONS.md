# Next actions

M00 is Complete; M01 is implemented locally and remains In Progress until remote gates.
Preserve ADR-006; no repeated repository-access or approval setup is needed.

| ID | Priority / status | Task | Acceptance / evidence |
|---|---|---|---|
| M01-FOUNDATION | Implemented, local checks passed | Monorepo, strict types, dependency review, emulator-only defaults, CI | Lockfile, build/lint/format, metadata register |
| M01-AUTH | Implemented, emulator/browser baseline passed | Auth lifecycle, profile, protected routes, capability policies | Actual Firebase/browser journeys; real cloud setup unverified |
| M01-SECURITY-TESTS | Local checks passed; CI pending | Final coverage/negative tests and exact-head remote CI | Expired/revoked/disabled identity, two users, denied rules, privacy, quota |
| M01-CLOSE | P0 In Progress | Review diff/secrets, commit/push, protected PR/merge, successful CI, annotated tag | Verify exact remote commit/tree and tag; then update completion evidence |
| M02-PLAN | Waiting for M01 completion | Curriculum/roadmaps full brief scope | Do not begin while M01 gate is open |

Keep KI-011–KI-013 visible. No native install scripts or cloud deployment are authorized
by local testing. All later requirements remain in the matrix without scope reduction.
