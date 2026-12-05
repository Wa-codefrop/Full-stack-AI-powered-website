# Current status — 2026-12-05

M05 is In Progress on milestone/05-assessments. M00–M03 are verified Complete; M04's
tested implementation checkpoint is integrated on develop, with live-provider evaluation
and final closure deferred by the owner's ADR-010 instruction. No M04/M05 completion tag;
main remains verified M03. M06–M12 Not Started. No paid activation or deployment.

M04 checkpoint protected PR 15 merged to develop 6ad3c8481a72a7548a102aa07d7ad517dd870383;
exact develop CI 47523261139 passed. Its tree matches the tested PR head. M04 passes 304
unique cases and preserves all mentor/privacy/security features. Real Claude/Gemini
quality/account/usage verification is Unverified; do not request keys to continue coding.

M05 initial internal core: versioned question/answer/rubric contracts, private reviewed
key validation and safe DTO construction, deterministic objective grading, explicit NSCT
integer blueprint and capacity-aware seeded paper assembly.50 new tests / 234 total unit
cases pass; focused core lines 99.29%/branches 97.22%. Full isolated regression passed 354 unique cases (341 backend + 13 Chromium);
see test-reports/M05_ASSESSMENT_CHECKS.md. No assessment HTTP/UI, persisted versions,
server attempts/timers/mastery or Part B enforcement/evaluation exists yet. Read
ASSESSMENT_ENGINE.md, M05_IMPLEMENTATION_PLAN.md and the M05 milestone report.

Next: publish reviewed M05 core checkpoint/exact CI, then immutable capability-gated bank
and rubric persistence with atomic audit, followed by trusted owner attempts/submission.
All full-brief/ADR-008 source requirements remain. Deferred real-provider proof is retained
in PROVIDER_EVALUATION.md; synthetic results never establish live model compatibility.

Development preview remains http://127.0.0.1:5173 with API3001 and original demo emulators
9099/8080/9199. Duplicate emulator launch was the reported port conflict. Fixed dev startup
reuses healthy services before building, handles bind errors and uses tsx watch. Preserve
local accounts/keys/logs; QA owns separate ports. Existing fourteen moderate development
issues and later actual cloud/privacy/backup/performance gates remain in KNOWN_ISSUES.
M03 release/tag evidence remains in .project/verified-milestones.json.
