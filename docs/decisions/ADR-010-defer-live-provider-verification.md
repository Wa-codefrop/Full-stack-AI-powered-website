# ADR-010 — Defer live provider verification and continue M05

Date: 2026-12-05. Status: Accepted owner workflow direction.

The owner said API keys will be added later and explicitly instructed the agent to
move on to the next required step. Continue development using synthetic providers;
do not require credentials, model IDs or a spending decision to begin M05.

This is a scoped exception to the sequential milestone gate. Verified M04 implementation
may pass a normal protected checkpoint merge into develop, then M05 starts from that
verified develop commit. Keep M04 In Progress with live model evaluation and final
release closure deferred. No M04 completion tag or production-readiness claim is allowed
while those checks remain unexecuted. Main and existing completion tags remain unchanged.

Claude/Gemini teaching/source/language quality, selected-model compatibility, usage and
actual account terms remain Unverified. Retain PROVIDER_EVALUATION.md and its evidence
worksheet. Revisit when the owner configures a connection; do not repeatedly block normal
coding on keys or make live calls/purchases without the relevant consent and usage budget.
AI-assisted assessment/evaluation stays unavailable without a saved supported connection;
objective scoring remains deterministic. Synthetic tests never become live-model proof.

Other functional/security/regression, protected PR, exact CI/remote, privacy, no paid
activation and no deployment rules remain. This decision does not waive assessment,
mastery, prompt-writing, source fidelity or any other feature requirement. Production
release still requires the deferred live-provider evidence or an explicit later decision.
