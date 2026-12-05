# Next actions — proceed to M05 under ADR-010

The owner explicitly deferred API-key/live-provider evaluation and instructed continued
development. Read decisions/ADR-010-defer-live-provider-verification.md. Do not request
keys, model IDs or spend to proceed. M00–M03 remain verified Complete; M04 implementation
passes local/CI acceptance but live verification and release closure remain deferred.
No M04 completion tag or production claim.

1. Finish exact-head CI for the owner-direction checkpoint; normal protected PR 15
   checkpoint merge into develop, verify exact remote develop SHA/tree and required CI.
   Do not promote this partial milestone checkpoint to main or create a completion tag.
2. Start milestone/05-assessments from verified develop. Implement the M05 plan beginning
   with immutable question/rubric contracts, deterministic objective grading and explicit
   NSCT rounding/blueprint allocation, then owner attempts/timers, mastery, Part B and UI.
3. Preserve all full-brief/ADR-008 requirements and meaningful security/regression tests.
   AI-assisted features use synthetic fixtures during development and remain unavailable
   without an owner connection. Real-model proof is retained in PROVIDER_EVALUATION.md
   for later execution when the owner configures it.

Dev repair a0fef0e exact push CI 47505617066 and PR CI 47505620981 passed. Subsequent
checkpoints need external remote/CI proof without self-embedding their own SHA. Preserve
running demo emulators and the preview at http://127.0.0.1:5173; do not inspect private
account data. QA uses separate ports and ignored logs. Finish builds before browser QA;
do not edit app/package files during its run. No deployment or paid activation.
