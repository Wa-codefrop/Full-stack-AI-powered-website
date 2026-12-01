# Next actions

M00 is Complete; annotated remote milestone-00-complete verified. Source/protection/
CLI/integration blockers are resolved. Preserve ADR-006; no repeated owner setup needed.

| ID | Priority / status | Task | Acceptance / evidence |
|---|---|---|---|
| M01-FOUNDATION | P0 In Progress | Verify versions/licenses/peers; scaffold React/Express/contracts and emulator config | Lockfile, reproducible type/lint/build, validated environment |
| M01-AUTH | P0 Pending | Firebase registration/login/Google/verify/reset/logout/revocation, profile and capability policy | Actual functional/negative/API/UI integration behavior verified |
| M01-SECURITY-TESTS | P0 Pending | Two-user isolation, denied rules, invalid tokens, production environment guards | Emulator/security/E2E/regression/CI evidence |
| M01-CLOSE | P1 Pending | Complete docs/report/PR/merge/tag workflow | Required M01 checks and remote tag verified |

All remaining requirements are preserved in the matrix and milestone plan. M02 starts
only after fully verified M01 completion. No paid resources or public deployment.
