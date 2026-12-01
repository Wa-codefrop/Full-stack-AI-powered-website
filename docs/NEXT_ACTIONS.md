# Next actions

| ID | Priority / status | Task and dependencies | Files | Acceptance / required evidence | Issue |
|---|---|---|---|---|---|
| M00-VERIFY | P0 Verified locally | Run local checker; review architecture/schema/security/cost consistency | scripts/verify_foundation.py; docs/test-reports | All static checks pass; limits and unrun runtime tests explicit | None yet |
| M00-PUBLISH | P0 Verified through aae2139 | After M00-VERIFY, publish reviewed commits via granted connector | Entire M00 foundation | Exact local/remote SHA matched; push + PR CI passed; draft PR #2 created | None yet |
| M00-SOURCE | P0 Blocked | Retrieve referenced authoritative syllabus/notification; direct official URLs currently unavailable | docs/SOURCE_REGISTER.md; data/curricula | Archive/hash source; compare every topic/weight/original term; record unknown 2027 policies | #1 |
| M00-REPO-POLICY | P0 Blocked | Connector branch-protection read returns 403; owner verifies main/develop CI/review policy | docs/GIT_WORKFLOW.md | Policy verified before merge; no bypass | None |
| M00-CLOSE | P0 Pending | Depends on VERIFY, PUBLISH, SOURCE and REPO-POLICY | M00 report; state/memory | All acceptance gates, required CI, merge and annotated remote milestone-00-complete verified | None yet |
| M01-FOUNDATION | P1 Not Started | Requires verified M00 tag; review exact package compatibility/licensing before scaffold | planned apps/web, apps/api, infra/firebase | Builds/type/lint/format and emulator/auth/two-user tests pass; actual run commands documented | None yet |
| M02-CURRICULUM | P2 Not Started | Requires verified M01; official curriculum reviewed | planned roadmap/curriculum modules | Full topic coverage, deterministic date/DAG/rescheduling and persistence tests | None yet |

See MILESTONES and the 207-row requirements matrix for all remaining authorized work.
Do not create completion tags or begin the next milestone while M00-SOURCE is open.
