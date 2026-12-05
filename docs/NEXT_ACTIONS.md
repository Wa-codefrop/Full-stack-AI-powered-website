# Next actions — M04 real-model and release gates

M00–M03 are verified Complete. M04 is In Progress; M05–M12 are Not Started.
Read M04_IMPLEMENTATION_PLAN, MENTOR_ENGINE, M04_MENTOR_REPORT and M04_MENTOR_CHECKS.

1. M04 draft PR 15 dev repair a0fef0e has verified remote/push/PR CI
   (47505617066 / 47505620981). Verify subsequent preparation checkpoints from GitHub metadata. Do not self-embed the checkpoint's own SHA. Local acceptance passes 304
   functional cases plus focused keyboard/visual checks, unchanged thresholds/timeouts.
2. Finish the selected real-provider/model evaluation in PROVIDER_EVALUATION.md. Owner selected Claude and Gemini;
   exact saved model IDs and secure local configuration are pending; user was asked without requesting
   a key in chat. Synthetic tests cannot replace teaching/terms/usage/source/language proof.
3. Only after all gates pass: update evidence, normal protected develop/main PR integration,
   exact main CI/tree and annotated remote completion tag. No partial tag or M05 work.

Preserve development services/logs; QA owns separate ports and its ignored log directory.
Finish builds/checks before browser QA; no app/package edits during its run. Do not repeat
functional checks unless changed code, failures or unresolved concerns justify it.
No deployment or paid activation. Assessed practical grading/mastery remains M05; files
M07; full-account/cloud readiness retain their later gates. No M04 completion is claimed.

Local setup finding: another npm run emulators conflicts with the suite already running
on 9099/8080/9199. Use the existing preview. A separate QA startup and functional synthetic
Auth/Firestore/Storage checks passed; EMULATOR_STARTUP_CHECKS records the reproduction.

Dev startup is repaired: a repeated `npm run dev` reuses the healthy app without a build;
partial/foreign ports fail clearly, API bind failures exit one, and installed tsx watch
avoids the reproduced native shutdown assertion. The restored preview is on 5173/3001,
with emulators and existing records preserved. See DEV_STARTUP_CHECKS for executed proof.

Provider preflight and the first bounded batch/evidence worksheet are ready in
PROVIDER_EVALUATION.md. Wait for the exact saved model, synthetic test-account identity
and approved spend before live calls; do not infer these from unrelated account records.
The nine-call batch is partial matrix coverage, not a completed provider acceptance.
