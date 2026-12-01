# UI and accessibility plan

Navy/indigo accents, semantic light/dark tokens, readable typography, 4/8 px spacing,
consistent cards and restrained motion. Dashboard starts with the next useful action,
then today's tasks, upcoming revision and honest evidence-based progress. Completion,
mastery and estimated retention have separate labels. Empty states invite an action;
loading, errors, retries and offline/provider failures are designed per route.

Desktop sidebar and mobile drawer cover every navigation entry in brief §22.2:
Dashboard, My Roadmaps, AI Mentor, Memory Map, Curriculum, Assessments, Mock Examinations,
Revision Center, Flashcards, Placement Preparation, Digital Library, File Tools,
Analytics, Notifications and Settings. Feature flags hide unavailable modules from
production. Settings support optional profile fields, learning preferences, timezone,
data export/deletion, consent and quotas. Onboarding permits skipping optional fields.

Roadmap supports calendar/timeline/checklist/Kanban/subject/milestone/graph views,
countdown, print, PDF and image export, progressively delivered in M02. Drag operations
also have keyboard move controls. Warn explicitly on exclusion of official topics.
Do not present fixed 53-day plans as universally feasible.

Memory graph provides search, subject filters, zoom/pan, expandable groups, timelines,
prerequisite warnings, exports and an equivalent navigable list. Grey Not Started,
blue Currently Learning, orange Needs Practice, green Mastered, red Weak Area and
purple Revision Due always include text/icons. Node details expose evidence, attempts,
misconceptions, study/revision history and next actions without claiming mind-reading.

Target WCAG 2.2 AA: semantic landmarks, accessible names, logical tab order, visible
focus, contrast checks, 200% zoom, reduced motion, touch targets, live status announcements,
errors associated with fields and chart data tables. Verify keyboard and screen-reader
flows manually and use automated axe checks at M01 onward. No compliance claim at M00.
