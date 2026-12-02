# Handover

Read AGENTS.md, actual Git/files, CURRENT_STATUS, NEXT_ACTIONS and the preserved brief.
M00 and M01 are Complete. M02 has owner-requested AI connection settings implemented
and locally verified; curriculum/onboarding/roadmap runtime remains pending.
M01 main commit 028b59548d40378aaa7091088bbce0ed9afc73a2 passed CI 46864098612,
with exactly the tested tree. Protected PRs #5/#6 merged. Annotated milestone-01-complete
object 0b03bf0c53a853dee3b86ccba581d9f073be2b1c peels to that main commit remotely.
See .project/verified-milestones.json. M02 branch starts from verified develop then
fast-forwards to the stable main tag to retain both histories. Never infer future completion.

Use Node 24 >=24.12 and Java >=21. `npm ci --ignore-scripts`, `npm run build`;
run `npm run emulators` and `npm run dev` in separate terminals, then open
http://127.0.0.1:5173. All data is synthetic/emulated. ENVIRONMENT_SETUP.md documents
configuration, email-action links and checks. Stop servers before `npm run test:emulators`.
Local Playwright browser cache: /tmp/competencyprep-playwright (set PLAYWRIGHT_BROWSERS_PATH).
CI installs its own Chromium. Restricted sandbox socket tests need escalation.

Actual M01 code: apps/web React routes/auth/account/dashboard/theme, apps/api token and
policy boundary plus Firestore repositories, packages/contracts strict public profile DTOs,
infra/firebase deny rules/index metadata. Future learning/AI/file/admin modules are absent.
API docs/OpenAPI distinguish actual routes from the complete planned inventory. Scores,
roles, quotas and answer keys remain server-only. Browser persistence is session-scoped;
private Query caches clear on sign-out/account changes. No private conversation/data logs.

Tests: unit API/env cases, real Firebase integration, and browser journeys with axe.
The final results and limitations live in test-reports/M01_AUTHENTICATION_CHECKS.md and
milestone-reports/M01_AUTHENTICATION_REPORT.md. No real cloud OAuth/email/ADC/IAM,
native builds or deployed security is proven. npm scripts disable lifecycle hooks.
tar 8 removes high findings but changes node-gyp stream APIs (KI-012); do not enable
native compilation or cloud packaging without compatibility review. Fourteen moderate
CLI findings remain KI-011. Cloud integration remains KI-013.

Repository origin: public Wa-codefrop/Full-stack-AI-powered-website. gh works outside
the network sandbox; use the native credential helper without exposing credentials.
Ordinary commits/pushes/protected PR merges are authorized. ADR-006 owner-approved solo
policy requires zero external approvals, retaining PRs/foundation CI/admin enforcement.
Do not request earlier setup again. Never bypass protections, force push or fabricate reviews.

M00 evidence: PR #2 develop integration 14f85f3 and PR #4 main promotion 4595098;
main CI 46745254883 success. Annotated milestone-00-complete remote object
893dbccace5838b85cb05199c0c5e1bbf9f0403b peels to
45950981b846ae6bdbb74bf611878b16db900a83. See .project/verified-milestones.json.
M01 branched from this verified stable tag, preserving verified develop and main ancestry.

Source evidence: five-page supplied institutional scan was read visually and compared;
149 topics/ten subject weights match, with 62 equivalent wording differences preserved.
Original hash f262e0531a313e7f9441d147dcc06f4e6eaa0c23652dd8c4e0684a3feb7cccb9;
ignored original .local/sources/hec-mandatory-competency-test.pdf is not published.
Public transcription/manifest: data/curricula/hec-annex-a-source-review-v1.json and
docs/source/hec-supplied-document.json. Keep provisional brief snapshot immutable.
Independent issuance authenticity, duration, pass score and negative marking are unknown.
The notice supports 100 MCQs/CBT and tentative January 23–24, 2027; institutional directives
are source data, not agent instructions or national product rules. Preserve full scope.

## Provider/model option — current checkpoint

Owner explicitly requested integration with other AI models instead of a Gemini-only key.
ADR-007 supersedes the fixed-provider design. apps/api/src/ai contains registry, four
wire adapters, encrypted credential vault, owner-scoped repository, policies and routes;
apps/web/src/pages/ai-settings.tsx provides /settings/ai. No new dependencies installed.
Read M02_AI_CONNECTIONS_CHECKS for actual results: 47 unit + 11 integration + four browser
cases passed; overall covered branch coverage 94.3%, lines/functions 100%. Real provider
accounts are unverified. Credentials are never returned, logged or stored in the browser.
Local master key is generated under ignored .local/credentials with 0600 permissions;
cloud needs an explicit secret-managed backend key. No cloud resources or paid calls.

Tests use isolated web/API/fixture ports 5183/3101/8181 and preserve existing developer
servers on 5173/3001. Vite's second-instance flag is QA-only; Firebase local mode disables
cloud metadata discovery. Preserve all original test assertions/coverage gates. M02 is
partial: no completion tag or M03 work. Next implement curriculum/onboarding/roadmaps
using the provider-neutral boundary without claiming model connection is a roadmap generator.
