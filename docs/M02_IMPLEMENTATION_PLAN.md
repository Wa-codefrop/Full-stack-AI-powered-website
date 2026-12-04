# M02 implementation contract

The complete brief §§5–7 remains the acceptance contract, with ADR-007 for provider
choice and ADR-008 for the active NSCT pattern. This file sequences implementation;
it does not reduce scope or declare the milestone complete.

1. Publish an immutable curriculum version from all 40 course pages (27–76, excluding
   summary pages). Preserve source CLO labels, outline text, prerequisites and per-course
   provenance. Separate source content from application estimates. Keep both legacy
   snapshots unchanged and map all 149 legacy topics conservatively; a related course
   is not evidence of exact equivalence. Validate unique IDs, DAGs and programme coverage.
2. Add optional, editable owner preferences. Blank answers and skipping are valid.
   Include every onboarding field, bounded study availability and civil dates/timezones.
   Use optimistic revisions to prevent cross-device lost updates. Diagnostics depend
   on M05 and must remain explicitly unavailable until that engine exists.
3. Implement immutable published generic curricula and capability-gated administrative
   publication; ordinary students cannot change shared curriculum or official provenance.
4. Build deterministic bounded civil-date/DAG/budget scheduling with explicit infeasibility,
   manual/AI/hybrid modes, legacy 53-day template, current-framework schedules, priorities,
   weak/strong areas, rest/commitments, revision and mock reservations. Never silently
   remove source topics or equate completed study with mastery.
5. Persist owner roadmaps, tasks and history with optimistic revisions; edits, duplication,
   pause/resume/archive, multiple goals and proposed rescheduling requiring approval.
   Preserve completed work and assessment references. AI recommendations use the selected
   connection only with explicit consent, quotas and schema validation; deterministic
   scheduling remains authoritative. No paid vendor calls by the development agent.
6. Implement calendar/timeline/checklist/kanban/subject/milestone/graph/countdown views,
   keyboard-accessible rearrangement, print/PDF/image export and personalized next action.
7. Verify all-source coverage, budgets/prerequisites/leap/DST/infeasibility, exclusion
   acknowledgment, completed/history preservation, ownership/races, a11y and regressions.
   Retain coverage gates. Update traceability, reports and state, publish and verify CI,
   use protected integration/promotion and remotely verify an annotated completion tag.

No M03 work, public deployment or completion tag while any M02 gate remains open.

## Pre-release implementation checkpoint — 2026-12-04

Items 1–6 now have local implementation and mapped runtime checks; item 7 remains the
release gate. Read ROADMAP_ENGINE.md and M02_ROADMAP_ENGINE_CHECKS.md for exact scope
and current results. Preferences seed reviewable plans; AI/hybrid advice is connected
through selected providers with consent/privacy/quota/idempotency and strict output.
All requested study views/exports and owner-approved rescheduling are implemented.
Diagnostic and automatic failed-assessment integration remain explicit M05 dependencies
(shared SR-05/SR-7.4/FR-005/FR-022 mappings), not completion claims for an absent grader.
Real vendor-account evaluation remains M04 and production/cloud proof remains M11.

All M02 local and protected release gates are now passed. The annotated remote tag and
exact main CI/tree evidence are recorded in .project/verified-milestones.json and the
M02 report. M03 may begin next; no future-module completion or cloud readiness is implied.
