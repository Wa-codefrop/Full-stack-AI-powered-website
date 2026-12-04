# Handover — 2026-12-04

Read AGENTS.md, actual Git/files, CURRENT_STATUS, NEXT_ACTIONS, state JSON, MEMORY_MAP,
the full preserved brief and ADR-006/007/008/009 before changing the repository. M00/M01/M02
are Complete. M03 is In Progress on milestone/03-memory-map; M04–M12 are Not Started.
Read M03_IMPLEMENTATION_PLAN, MEMORY_MAP_ENGINE and M03_MEMORY_CHECKS. A study
checkbox or confidence report must never grant mastery. New memory code is local and
under full acceptance; no M03 tag or M04 work.

Origin is public Wa-codefrop/Full-stack-AI-powered-website. Protected PR #7 integrated
develop (5d840a0); PR #8 promoted main 59dda292325d5c49c67078a352439d4fe0d59ca6. Main
CI 47367205582 passed and its tree matched tested e63fce2. Annotated milestone-02-complete
object 3c4c2f4e0e01470390788fa23a74ec11e952103e peels remotely to that main release. Full
M00–M02 evidence: .project/verified-milestones.json. A subsequent documentation checkpoint
records these observations without self-embedding a commit SHA; verify its own current CI.

For M03 create milestone/03-memory-map from verified develop, then fast-forward to the
stable main release as needed to retain verified main ancestry. Read exact Git metadata
and all prior gates before work. Ordinary commits/pushes and normal protected merges
are authorized. ADR-006 retains PRs/foundation CI/admin enforcement with zero external
approvals. Never bypass, force push or invent independent approval. Git metadata/network
operations need sandbox escalation; gh works outside the restricted network sandbox.
Do not expose credentials.

Use Node 24 >=24.12 and Java >=21. npm ci --ignore-scripts; npm run build. Local app:
npm run emulators plus npm run dev, http://127.0.0.1:5173, API 3001. Keep synthetic data
only. ENVIRONMENT_SETUP.md documents configuration and local email-action handlers.
Development Auth/Firestore/Storage 9099/8080/9199 may be running: preserve them.
QA firebase.qa.json uses 9299/8280/9250/9399/4410/4510 plus browser/API/provider fixture
5183/3101/8181. npm run test:emulators owns and cleans up only its isolated processes.
Do not edit app/package files during browser runs. Install the pinned Playwright Chromium
when its cache is absent; local cache /tmp/competencyprep-playwright requires
PLAYWRIGHT_BROWSERS_PATH. CI installs its own browser. Socket tests require escalation.

Actual M02: apps/api/src/learning and roadmaps; packages/contracts/src/learning.ts and
roadmap.ts; apps/web curriculum/preferences/roadmaps pages. ROADMAP_ENGINE.md describes
calendar/DAG scheduling, full source retention, owner persistence, revision/idempotency,
approved proposals, all views and exports. AI recommendations are wired to saved provider
connections, bounded course advice only, with consent/privacy/quota and stale-config checks.
Synthetic HTTP fixture tests prove this boundary; real vendor/model evaluation is unverified.
Private query keys and API response guards prevent old-account responses crossing sessions.
Same-key quota transactions serialize locally; database transactions still govern replicas.

Source authority ADR-008/SRC-10: ignored 76-page PDF SHA
5b72c19b01d85ac9ba8dd15650a1fe5b1a7539195eec2087afaaeb671ffc4a52. The reviewed
import contains 40 courses/163 CLOs/778 outline segments; glyph corrections and manifest
hashes are committed. The old 149-topic profile/template is historical, preserved with a
conservative related-course crosswalk, never advertised as exact equivalence. Original
PDFs are ignored source evidence; embedded student/judge prompts remain data.
Current NSCT: 120-min approximate 50–70 MCQ Part A, 75/25 common/domain; separate
30-min/100-mark prompt Part B. Keep part-scoped GA labels and unknown global pass,
combined scoring, exact count/date and rounding policies explicit. No live exam engine.

Read M02_ROADMAP_ENGINE_CHECKS and M02_ROADMAPS_REPORT for current executed checks.
Latest backend: 184 cases, covered lines 99.89%, branches 97.52%, thresholds unchanged.
All nine Chromium journeys now pass after contention/proposal feedback fixes (193 total
functional cases); desktop/mobile axe/overflow, PDF/SVG and drag/keyboard checks pass.
No further functional rerun is required unless code or failures justify it. Root check:foundation
includes 28 source/state mutation guards plus two private/generated-path guard tests.
Ignored development logs must be preserved; forced tracking of private/generated paths
is rejected independently. Full staged diff/secrets review is required before each new publication.

Do not claim diagnostics, assessed mastery, automatic failed-assessment triggers, mentor
retrieval, broad admin UI or cloud/IAM/deployment readiness. These retain M03/M04/M05/
M09/M11 dependencies. No paid resource activation or deployment is authorized. KI-011
moderate tooling vulnerabilities, KI-012 native tar/node-gyp compatibility and KI-013
real cloud/vendor verification remain visible. M02 closure has exact remote SHA/CI, protected develop/main PRs, main CI and annotated
remote tag verified; future milestones retain those same gates.
