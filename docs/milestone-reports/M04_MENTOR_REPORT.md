# M04 mentor report — 2026-12-05

Status: In Progress. M00–M03 verified Complete; no M04 completion tag or M05 work.
Scope authority is the complete brief §§9–10 and ADR-007; see M04_IMPLEMENTATION_PLAN.

Implemented source under verification: owner topic/version-bound lesson sessions, all five
learning modes, server-owned five-stage sequence, additional explanation actions/languages,
separate private MCQ keys and immutable formative submissions, practical-response feedback,
failed-practice reteaching and trusted prerequisite checks. Practice never grants mastery.
The versioned assessment/mock/practical-rubric engine and assessed unlock integration remain
M05. Uploaded-document context/citations remain M07 and are explicitly unavailable.

Context has separate official-outline, preferences, learning memory, assessment summaries,
student notes, conversation summary/recent excerpts and optional matching roadmap namespaces.
Each private namespace requires consent. Input bounds use UTF-8 bytes, not word counts;
outputs use strict schemas and source-ID checks. No AI tools, network/query selection,
client-supplied prompt/model/endpoint or AI authorization exists. Generated text, code,
tables, bounded MathML and typed SVG diagrams render using inert React elements.

Firestore transactions reserve owner/global UTC-day requests/tokens before egress, serialize
owner calls under expiring leases, bind UUID retries to request content and maintain private
response reuse without duplicate egress. Consent/context/configuration/session fences reject
late replies. Failed/ambiguous calls retain their reservation; known bounded usage reconciles
it. Corrected/deleted included memory clears derived conversation. Saved lessons remain
readable without a provider. Consent withdrawal/deletion clears private content; metadata
usage remains. Error reports are private records, never claims of human review.

Local acceptance passed 184 unit + 107 real Firebase integration + thirteen Chromium
journeys (304 unique functional cases), plus focused keyboard/visual follow-up on the same
two mentor journeys. Covered lines 99.42%, branches 97.05%; every critical mentor module
exceeds 90% branches. Context/policy/routes/contracts have 100%, repository 96.24% and
service 95.45%. Type/lint/format/build/secrets and additional strict test type checks pass.
Desktop/mobile/dark axe/overflow and visual review pass. All original regressions pass.
Fresh audit: zero runtime/high/critical findings, fourteen known moderate tooling findings.
No dependencies were added. Source/index configuration changes were not deployed.

Earlier fixture/socket/coverage/accessibility findings and their fixes are preserved in
M04_MENTOR_CHECKS. No assertion/timeout/threshold was weakened. The missing dark-mode
inline-link underline and visual checkbox/radio issue are corrected. Trusted evidence/
advice writes now advance the parent graph revision to fence all-topic context races.
Private completed-request reuse expires after 24 hours; fresh checkpoint validation rejects
normalized scenario repeats. Prior formative submissions remain separate from M03 grades.

Current publication action: reviewed draft checkpoint, exact remote SHA and its required
CI. Do not merge a milestone release or create a completion tag before the pending gate.
This report must not embed its own commit SHA; inspect current branch/PR metadata for
publication evidence. Existing verified M03 main/CI/tag remain unchanged.

Real selected-provider quality, language accuracy, strict-output reliability, source fidelity,
usage/charges and provider terms evaluation remain a mandatory separate gate. Synthetic
fixtures cannot establish those facts. No private real student data, paid service activation
or cloud deployment has occurred. No M04 release/production readiness is claimed.

Local dev startup repair is included in this draft: pre-build port checks/reuse, correct
Express 5 listen-error handling and installed tsx watch. Fresh startup/proxy/shutdown and
preservation of emulator data are verified in test-reports/DEV_STARTUP_CHECKS.md. This
maintenance work does not satisfy the pending real-model or milestone release gates.


Owner workflow update: ADR-010 defers live-provider evaluation and permits a protected
M04 implementation checkpoint on develop followed by M05 development with synthetic
providers. Earlier instructions making keys/live evaluation a prerequisite to M05 are
superseded only for this progression. M04 remains In Progress, live checks Unverified;
no M04 completion tag or production readiness is claimed. Do not request keys now.
