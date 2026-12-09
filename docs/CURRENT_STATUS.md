# Current status — 2026-12-10

M06 is In Progress on milestone/06-revision-placement. Owner approved progression
with M04/M05 external calibration/sign-off deferred (ADR-011). M00–M03 remain verified
Complete; main/completion tags stay M03. No paid call/activation, deployment or M07 start.

The first M06 checkpoint implements private manual flashcards, notes and personal
misconception/mistake entries; subject/folder/bookmark/search/edit/plain-text export/
delete; daily due queue and adaptive1/3/7/14/30-day self-reported review history; opt-in,
on-demand deduplicated in-app revision reminders with owner timezone and frequency fences.
Ratings cannot grant mastery. Current content deletion retains only content-free review/
operation metadata. See REVISION_CENTER and M06_IMPLEMENTATION_PLAN for exact scope/bounds.

687 unique app cases passed:669 unit/API/Firebase across35 files and18 browser journeys
(the full prior16 regression plus both final M06 reruns). The initial note-selector
timeout was corrected to use the accessible combobox role; both final journeys passed.
Global lines98.97% /branches96.42%; new policy100%, repository98.14%, service95% branches.
Build/type/lint/format/strict test typing, foundation/negative/artifact guards, secrets and
high-severity audit pass. Existing14 moderate tooling advisories and known bundle/compiler
warnings remain; no dependency/lockfile change. See M06_REVISION_CHECKS for exact run scope.

Baseline PR17 is merged as39da9cfdb1dceee61c8082331659bc398031348d, tree
ac7e210b060c016d73b0a0034558a9126788a8b8; exact develop CI47898177760 passed17 offline,
649 backend and16 browser cases, rechecked on resume. Current M06 head/push/PR/develop
CI and protected integration must be verified externally; GitHub remains authoritative.

Generated cards/summaries, trusted incorrect-answer imports/reattempts, rapid-fire practice,
weak-topic recommendations, placement/interviews and personal analytics remain M06 work.
Only on-demand revision reminders exist in this checkpoint; no worker/email/push or other
reminder categories. Live provider and genuine30–50-script/two-human calibration remain
unexecuted under ADR-010/011. No M04/M05/M06 completion tag or production-readiness claim.
