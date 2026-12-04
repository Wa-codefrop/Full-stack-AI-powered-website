# Curriculum and learning preferences

Local M02 implementation; not milestone completion or a deployed service.

## Source import

`data/curricula/nsct-2027-curriculum-v1.json` imports 40 course pages: ten common
core and three domain courses for each of ten programmes. It contains 163 CLOs and
778 outline segments. Each course and segment records SRC-10, PDF page and source
provenance. Original CLO IDs, taxonomy (including source inconsistencies), prerequisite
wording and complete outline text are retained. A missing taxonomy is null, not inferred.

Outlines are segmented only at commas/semicolons outside parentheses. This is an
application grouping, not a claim that the source prescribes that topic hierarchy.
Thirty minutes per segment is an adjustable planning estimate, not official teaching
hours, difficulty or a promise of readiness. Source difficulty is unspecified.
Course weights use rational numbers: 15/2% for each common course and 25/3% for each
programme course, totaling 100% for every programme.

The PDF text layer loses quoted/glyph-bearing text on pp. 36, 50, 51 and 75. Explicit
corrections live in `nsct-2027-extraction-corrections.json`; pp. 36/50/51 were rendered
and visually checked, as was p. 75 containing the repeated architecture content. The
manifest must distinguish text review from visual review and does not authenticate
HEC/NCEAC issuance. The original PDF remains ignored and is not republished.

Rebuild locally using `pdftotext -layout` on the ignored source archive, then
`python3 scripts/import_nsct_curriculum.py /tmp/competencyprep-nsct-framework.txt`.
Converters are development tools only; the API never opens/converts a PDF.
Published versions must not be overwritten: future changes create a new version.

The original 149-topic snapshots are unchanged. The separate legacy crosswalk includes
every ID and conservatively records related courses only. It explicitly does **not**
certify exact topic equivalence. Old Web Development content, for example, is related
to IT domain content, not automatically a common-core requirement for every programme.
External prerequisites (e.g. Programming for Artificial Intelligence, Advance Statistics)
are preserved as external requirements, never silently aliased to a different course.

## Actual API

All routes require a revocation-checked Firebase ID token and the shared request quota.

| Method/path | Behavior |
|---|---|
| GET `/api/v1/curricula` | Two source profiles plus up to 50 newest administrator-published versions |
| GET `/api/v1/curricula/:id/versions/:version` | Exact immutable version; 404 if absent |
| POST `/api/v1/admin/curriculum-versions` | Verified `curriculum:publish` capability; strict schema and acyclic prerequisites; 64 KiB request ceiling |
| GET `/api/v1/me/preferences` | Own saved preferences, revision and timestamp; empty defaults if unanswered |
| PUT `/api/v1/me/preferences` | Full optional-answer replacement with expectedRevision; 409 on a stale edit |

Administrative publication atomically creates a version and content-free audit metadata.
Existing versions return 409; the reviewed NSCT namespace is reserved for the repository
source-import workflow. Administrator additions must label provenance `administrator`
and cannot assert independently authenticated source status. No browser role grants or
public curriculum write rules exist. Larger curriculum imports currently require the
repository-reviewed workflow rather than raising the global request-size limit.
Curriculum administration currently has an API; the broader administrative UI is M09.

Preferences store under the token owner's `users/{uid}/private/learningPreferences`.
No request accepts an owner, role, mastery or earned score. Firestore transactions make
simultaneous updates conflict instead of silently losing answers. Blank answers remove
optional data. Target score is a personal goal, not an official pass score or earned grade.
Study/rest days cannot overlap; dates are validated civil dates and zones are IANA names.
Browser caches are owner-keyed and clear on sign-out/account change. Client rules deny
all direct preference reads/writes, including the owner's; all access uses the API.

## Actual UI and remaining scope

`/curriculum` browses the programme's thirteen courses, full CLOs, prerequisite notes and
all outline segments, with content search and source pages. `/preferences` covers all
optional onboarding answers; name editing stays in Account & security. Skip and later
editing are available. The dashboard links to preferences or curriculum based on saved
answers. The optional diagnostic is explicitly unavailable until M05 assessments.

Study roadmaps now consumes these immutable versions and seeds reviewable planning
answers from optional preferences. Scheduling, modes, all requested views and approved
rescheduling are implemented; see ROADMAP_ENGINE.md and its current test report. A
checklist completion remains self-reported study, never assessed mastery. Generic
administrator/AI-suggested provenance may leave page/hash unknown; source-transcribed
records require them. The historical 149-topic runtime adapter has no invented CLOs.
The conservative crosswalk is not topic-by-topic equivalence certification. Diagnostic
assessment remains M05; broad curriculum administration UI remains M09. No deployed
cloud or real vendor-account proof is claimed.
