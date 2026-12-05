# M04 mentor checks — 2026-12-05

Status: local acceptance passed; real selected-provider evaluation and protected release
gates remain. No M04 completion tag or M05 implementation.

Final full suite: 184 unit + 107 real Firebase integration + thirteen Chromium journeys,
304 unique functional cases. Covered API/contracts: 99.21% statements, 99.42% lines,
98.30% functions and 97.05% branches. Original 90% thresholds are retained. Critical
mentor context, policy, routes and contracts have 100% branches; repository 96.24% and
service 95.45%. All original M01–M03 functional/browser regressions pass.

The final pure renderer/unit subset passes 21/21 after the visual layout fix. An optional
whole-unit rerun hit a permission-review timeout before launch; no test failed. The
focused subset requires no socket permission.

A focused follow-up passed both mentor browser journeys with explicit keyboard Enter
activation. This repeats two of the thirteen journeys and is not counted as extra cases.
Desktop/mobile/dark screenshots were visually inspected, including a readable 390px mobile
viewport. Axe WCAG2/2.1/2.2 AA and overflow checks pass. Typecheck, lint, format, build,
secret scan and strict additional type checking of the new unit/integration tests pass.
All 3,769 foundation checks and 30 negative integrity/private-artifact guards pass.

Executed security/business cases cover server five-stage transitions, guided outline-order/
trusted-prerequisite gates, all five modes/actions and supported language selection, strict
field/owner/model/prompt injection rejection, 3–5 MCQs plus practical, stage-five free-form
key echo removal, pre-submission key isolation and immutable formative submission. Passing
practice never grants mastery. Failed practice retains prior submitted feedback, targets
misunderstood scenarios and rejects normalized repeated checkpoint text.

Context tests verify separate preference, long-term memory, assessment-summary, note,
conversation and official-outline namespaces; exclusion of identity/institution/unrelated
notes; approved mastered prerequisites; version-matched roadmap context; UTF-8 input bounds;
unknown citations and malformed diagrams. No file context is fabricated before M07.
Generated Markdown/code/tables/MathML/typed SVG remain inert; no HTML, script, external
image/embed, query/tool/network action or assessment authorization is executed by AI.

Real database transaction tests prove exact completed-request reuse without another call,
conflicting/pending/failed/expired UUID rejection, reserve-time duplicate-replica races,
owner/global quotas, corrupt-state failure, cross-midnight usage, lease expiry/inconsistency,
and stale consent/memory/preferences/configuration/deletion rejection. Included-context
correction invalidates derived saved responses. Trusted evidence/advice advances graph
revision, including evidence on another prerequisite topic. Direct client reads/writes of
sessions, requests, keys and quotas are denied. Content deletion, active-session quotas,
tombstone-safe lists and private reports are covered. Provider disconnect/outage preserves
saved lessons, and unknown/failed usage retains a conservative reservation.

Primary native wire-format fixtures prove the internal 2,048 output-token/45-second mentor
options while connection tests/roadmap advice retain 512/15-second defaults. Gemini thought
metadata is added when supplied. Fresh dependency audit: fourteen moderate development-tool
findings, zero high/critical and zero runtime findings. No dependency/version was added.

Earlier attempts are not hidden: unprivileged HTTP tests hit EPERM and passed with local
socket permission. Initial emulator setup used raw bytes instead of canonical base64 for
a synthetic vault key, corrected before cases ran. A subsequent 39/40 run found the test
itself requested a prerequisite cycle; the valid acyclic fixture passes. The first full
browser run found an actual missing underline on the new mentor link inside dark memory
details. The link was underlined; unchanged old accessibility assertions then passed.
Coverage gaps were filled with real context/transaction cases, not reduced thresholds.
Visual review corrected oversized checkbox/radio layout and made diagram labels readable
on phones using a single-column layout plus complete node/connection text. Final cache-expiry/fresh-question
and keyboard follow-ups passed; original test timeouts/assertions remain.

Build: main 688.03 kB raw/204.01 kB gzip; lazy graph 248.63/85.57 kB. Existing raw-main
chunk and compiler directive warnings remain; no production load/LCP/cloud claim. Private
mentor content has index exemptions in source configuration only; nothing was deployed.

Pending mandatory proof: selected real model teaching accuracy, language/source fidelity,
strict output reliability, current processing terms, output/thought-token semantics and
actual usage metadata (PROVIDER_EVALUATION.md), followed by exact-head CI, normal protected
integration/main CI and annotated remote completion tag. Synthetic provider fixtures do
not establish these facts, universal model compatibility or provider invoices. No external
paid call, paid resource activation, real student data or deployment was used.

Additional local environment diagnosis on 2026-12-05 reproduced the owner's duplicate
emulator-launch failure and confirmed a healthy original suite. Fresh synthetic Auth/
API/Firestore/Storage operations and a clean Java 21 QA startup passed; fixtures alone
were removed, existing services/data retained. These checks do not increase the 304-case
product acceptance count or satisfy live-model evaluation. See EMULATOR_STARTUP_CHECKS.

After the dev startup repair, the complete isolated Java 21 regression passed again:
291 backend cases and thirteen Chromium journeys, 304 unique cases; coverage unchanged
at lines 99.42%/branches 97.05%. Type/lint/format/build, secret scan, foundation and 30
negative/private-artifact guards pass. Startup conflict/reuse/fresh-launch/shutdown checks
are recorded separately in DEV_STARTUP_CHECKS; no product case count is inflated.


Owner workflow update: ADR-010 defers live-provider evaluation and permits a protected
M04 implementation checkpoint on develop followed by M05 development with synthetic
providers. Earlier instructions making keys/live evaluation a prerequisite to M05 are
superseded only for this progression. M04 remains In Progress, live checks Unverified;
no M04 completion tag or production readiness is claimed. Do not request keys now.
