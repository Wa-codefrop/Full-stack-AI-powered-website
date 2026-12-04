# Deterministic roadmap engine

M02 local implementation. Read the current test report and project state for verification
and protected publication gates. No cloud deployment is claimed.

## Calendar and source policy

`packages/contracts/src/roadmap.ts` validates strict bounded requests. Civil dates are
YYYY-MM-DD in a stated IANA zone, with at most 1,096 inclusive planning dates. Calendar
arithmetic advances civil days, not 24-hour local timestamps, so DST does not add/drop
study dates. Each weekday can override the default minutes. Study days, weekly rest,
explicit rest dates and fixed personal/assignment/examination commitments determine
capacity, clamped at zero. No study is allocated on an unavailable date.

The compiler includes every selected programme's source topic, preserving its ID and
source-required flag. Excluded topics remain explicit records and require acknowledgment;
excluding a prerequisite does not count as completing it. External prerequisite names
must be reviewed, never silently mapped to a different selected course. Prior knowledge
is explicitly self-reported and cannot award mastery. Base study estimates are adjustable
application defaults: weak subjects multiply them by 1.5; strong subjects by 0.8. For generic curricula,
introductory/advanced difficulty scales otherwise default estimates by 0.8/1.5; explicit
administrator/topic estimates retain their stated base. Derived weak-area minutes are
not silently capped. Topic
overrides, priorities and custom subjects/topics/subtopics are supported. Unknown source
difficulty remains unspecified. Source terminology is not rewritten by the scheduler.

The legacy adapter publishes the original 149 terms under a separate historical profile,
with empty CLOs because the old notification provides none. Template mode is restricted
to that profile: 9/5/5/5/5/5/5/5/3/3 days, then three revision/mock/placement days over
the original 53-day window. Other valid ranges scale those subject windows. Availability
constraints can still make a template infeasible. It is never advertised as the active
NSCT 2027 blueprint. The current framework uses its separate ten-plus-three courses and
an optional Part B practice reservation. Reserved mocks/prompts are study tasks, not live
exam attempts, AI-graded answers or earned scores.

## Scheduling

Validate unique IDs, existing prerequisites and an acyclic task graph before allocating.
Choose ready tasks by earliest deadline, explicit preferred order, source weight/priority
and stable task ID. Split minutes over eligible dates, respecting prerequisite finish
dates. Same-day sequence numbers retain execution order. Missing capacity/deadline fits
and blocked prerequisites are returned with the exact remaining work; important topics
are never removed to manufacture a feasible result. Alternatives explain extending the
deadline, adding capacity, reviewing estimates/order or restoring prerequisite coverage.
This is a deterministic scheduling heuristic, not a proof that no possible alternative
ordering can fit a complex deadline-constrained graph.

Completion is an owner self-report with a server timestamp, not evidence of mastery.
Completed task metadata and original allocations are preserved. Already-completed work
does not occupy future planned slots; actual completion acknowledgment determines the
prerequisite date. A completion update adjusts remaining-work summaries without silently
changing task dates. Subsequent date changes require a proposal.

## Persistence and approval

Roadmaps, proposals and history live below `users/{token uid}/roadmaps`. No request accepts
an owner, grade, role or mastery value. Direct browser database access remains denied.
New plans use a UUID Idempotency-Key, bound to normalized request content and owner;
same-key retries return the saved plan, different content returns 409. Saved plan count
is transactionally capped at 50 per owner including archives. Serialized plans/proposals
are capped at 700,000 UTF-8 bytes, below Firestore's document limit. Large nested values
have local index-exclusion declarations; no cloud index deployment is claimed.

Updates require the loaded revision. A simultaneous edit wins once; stale edits get 409.
Pause/resume/archive do not erase history. Archived plans are read-only; duplication
creates a fresh checklist without copying completion claims. The source is unchanged.
Completed/excluded tasks cannot be rewritten by the checklist endpoint.

Rescheduling creates a persisted pending proposal against the current revision. It
preserves completed tasks and event history, explains the change and previews all dates
and unscheduled work. Changing the curriculum version/programme requires another roadmap.
Approval checks owner, base revision and the 24-hour expiry in one transaction, applies
the candidate once and appends an event. Repeated approval is idempotent; another edit
invalidates an unapplied proposal. No rescheduling endpoint deletes assessment records
or writes scores; assessment integration remains M05 work.

## Actual routes and views

All paths have the `/api/v1` prefix and require revocation-checked authentication plus
the shared per-owner API quota. Strict schemas reject unknown fields.

| Method/path | Behavior |
|---|---|
| GET `/roadmaps` | Own most recent 50 plan summaries |
| POST `/roadmaps/preview` | Deterministic unsaved preview |
| POST `/roadmaps` | Save with UUID Idempotency-Key |
| GET `/roadmaps/:id` | Own persisted plan |
| PATCH `/roadmaps/:id/tasks/:taskId` | Expected revision + self-reported status |
| POST `/roadmaps/:id/actions` | Pause/resume/archive/duplicate; duplication also uses an idempotency key |
| POST `/roadmaps/:id/proposals` | Persist proposed remaining-work schedule with idempotency key |
| GET `/roadmaps/:id/proposals` | Ten most recent saved proposals |
| POST `/roadmaps/:id/proposals/:proposalId/approve` | Explicit approval against base revision |
| GET `/roadmaps/:id/history` | Most recent 100 events; older history retained |

The planner/editor supports constraints, source exclusions, custom tasks, milestones,
revision/mock reservations and proposals. Roadmap views include daily checklist, month
calendar, timeline, kanban, subjects, milestones and a zoomable subject-prerequisite
graph with accessible subject controls. Manual task dependencies appear on task cards.
Drag-and-drop and Earlier/Later controls propose reordering rather than silently applying
new dates. The dashboard uses the saved active plan to identify prerequisite-ready work.

Print/save PDF uses the browser print workflow, with a separate full-plan print layout.
SVG image export includes every task/date as escaped text in a standalone image; there
is no active HTML, script, provider call or third-party export service. Browser/SVG/PDF
checks must be executed before these are reported as verified. No PNG or direct native
PDF-generation library is claimed.

## Selected-provider AI advice

The runtime attaches the same operator-approved provider registry, encrypted credential
vault and bounded transport used by AI connections. Verified email, a saved connection
and explicit plan-specific consent are required for AI/hybrid creation. The model receives
only the first 500 objective characters, programme, public course IDs/names and selected
weak/strong/priority IDs. The student controls objective text and should review it before
consenting. Names, email, institution, private custom tasks, dates/hours, files, conversations
and assessment records are not automatically transmitted. The objective is untrusted data.

Strict output permits unique selected course IDs and a bounded explanation only. The
compiler retains every source topic; the deterministic engine owns capacity, dates,
prerequisites and feasibility. The model cannot choose tools, database queries or scores.
All four wire protocols are implemented; compatibility with every vendor/model is not
claimed. Actual roadmap HTTP integration is exercised against a synthetic local provider.

An owner-scoped UUID reservation binds the input and connection revision before egress.
Five requests per UTC day and a 30-second cooldown are transactional across API instances.
Successful retries reuse advice; pending/failed reservations require an explicit new
request rather than automatic provider retries. A full saved-plan quota blocks egress.
Transport limits remain 15 seconds, 512 output tokens and 256 KiB responses. Changed or
deleted connections reject stale replies. Failures consume quota because cost may have
already occurred. Reservations store private advice/usage with a seven-day expiry field;
cloud TTL activation and deletion enforcement are unverified. No cloud TTL is presumed.

Deterministic preview, manual/template creation and approved rescheduling do not call a
provider. Rescheduling AI/hybrid plans reuses labelled saved advice; it never silently
purchases a new recommendation. Mentor context/retrieval is M04, diagnostic/failed-assessment
integration is M05, broader administration UI is M09 and cloud readiness is M11. The
proposal contract accepts an assessment reason but no live assessment engine exists yet.
See ADR-009 and M02_ROADMAP_ENGINE_CHECKS for actual privacy/quota/error/race evidence.
