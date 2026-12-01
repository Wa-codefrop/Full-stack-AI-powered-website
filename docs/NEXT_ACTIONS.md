# Next actions

| ID | Priority / status | Task and dependencies | Files | Acceptance / evidence | Issue |
|---|---|---|---|---|---|
| M00-VERIFY | P0 Verified locally | Static checks and negative guards, including source provenance | scripts; docs/test-reports | All checks and 13 negative tests pass; runtime limits explicit | — |
| M00-SOURCE | P0 Verified for supplied scan | Five pages read; original local archive/hash; all terms/weights mapped | docs/source; data/curricula | 149/149 topics, 100% weights, page refs, unknown policies retained | #1 closed |
| M00-SOURCE-PUBLISH | P0 Verified at 9678b49 | Commit/publish source review and verify exact SHA/CI; resolve #1 | Source review and memory artifacts | Remote SHA matches; push/PR CI passed; #1 closed | #1 / PR #2 |
| M00-REPO-POLICY | P0 Verified | Both protected; foundation enforced for everyone; additional settings owner-confirmed | docs/test-reports/M00_REPOSITORY_POLICY.md | Independent branch metadata plus owner evidence; no bypass | KI-008 resolved |
| M00-CLOSE | P0 In Progress | Requires source publication and repository policy | M00 report; state/memory | Required CI/PR merge and annotated remote milestone-00-complete verified | PR #2 |
| M00-PR-REVIEW | P0 Blocked | Protected merge rejected with 405 requiring one independent write-access approval | PR #2 | Collaborator reviews latest head and approves; recheck CI before merge | KI-010 |
| M00-TAG-AUTH | P0 Blocked | Owner CLI login for annotated tag publication; plugin has no tag-create capability | docs/GIT_WORKFLOW.md | gh auth login + gh auth setup-git; exact remote tag verification | KI-009 |
| M01-FOUNDATION | P1 Not Started | Requires verified M00 tag; review package compatibility/licensing | planned apps/web, apps/api, infra/firebase | Auth/emulator/two-user/build/type/lint/CI checks pass | — |
| M02-CURRICULUM | P2 Not Started | Requires verified M01; use reviewed source terms | planned curriculum/roadmap modules | Generic versioned source import and deterministic roadmap tests | — |

All 207 requirements remain assigned. Source comparison resolves the prior missing-PDF
gate; it does not implement the M02 curriculum module or complete M00 merge/tag gates.
