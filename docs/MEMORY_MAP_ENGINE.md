# Student memory map implementation — M03

M03 local implementation is undergoing acceptance; read current state/report before
claiming completion. The full brief §8 remains scope authority. No deployment occurs.

## Data and source boundaries

Owner-scoped memory maps bind an immutable curriculum ID/version, programme and IANA
zone. The catalogue supplies all selected subjects/topics/source subtopics; related
legacy sources remain separate. Source descriptions and unknown/external prerequisites
are retained. Subject and generated subtopic IDs use namespaces that cannot collide
with valid generic topic IDs. Source topics are never dropped to fit a view or export.
Limits: 20 saved maps/owner, 2,000 source topics and 10,000 graph nodes per map; 600,000
serialized UTF-8 bytes per sparse topic state. Oversized expansions fail explicitly.
Creating a different version retains earlier maps/evidence rather than copying scores.

users/{uid}/memoryMaps/{uuid} stores versioned metadata, creation hash and graph-edit
fence. topics/{topicId} stores revision, optional personal fields, cumulative graded
receipt count, newest 50 receipts and newest ten labelled AI recommendations. Individual
immutable receipts remain in topics/{topicId}/evidence/{source UUID}. history/{id} stores
content-free action metadata, never old copies of optional notes or advice. Lists and
archives use owner-scoped bounded queries; history/evidence pagination returns 100 items
with a cursor bound to that exact map/topic. Direct Firestore/Storage client rules deny
all access. Large topic fields have local index exemptions; no cloud index deployment.

Optional fields: confidence 0–5, currently-learning self-report, notes, personal mistakes,
personal subtopics, related topics, personal learning prerequisites and up to 200 dated
self-reported study/revision sessions. Corrections use full replacement plus expected
revision. Removing/re-adding a session corrects its date/minutes; no measured timer is
claimed. Dates cannot be future dates in the map's zone. Deleting optional personal
memory clears those fields and saved AI advice, preserving grades/attempt count/archive.
Personal map titles can be corrected with their own revision. Creation UUID retries
return the existing current map; conflicting content returns 409.

Dependency edits validate the complete topic/course prerequisite DAG inside a transaction.
A parent graph fence makes simultaneous edits retry against current dependencies; two
individually valid edits cannot jointly introduce a cycle. Related-concept links may be
cyclic and are labelled personal. Source-outline learning-path links are application
suggestions, never invented official prerequisites. External prerequisites remain explicit
and prevent a claim of complete in-map prerequisite evidence. Flexible study is allowed.

## Evidence, mastery and retention

Only internal trusted grading-service methods accept strict bounded scored receipts; no
HTTP score/mastery writer exists. Receipts bind the owner/map/version/topic, UUID source
and grading policy. Replays are idempotent, conflicting reuse fails, and previous graded
records are never overwritten. M05 will supply actual graded attempts; synthetic fixtures
currently exercise this adapter without claiming a live quiz/practical grader.

A proposed policy is visible but unapproved by default. Publishing an immutable active
policy requires a verified signed curriculum:publish capability and expected active
version; publication and audit are atomic. It is application policy, not an official NSCT
pass mark. Default proposal: latest objective 50%, practical 30%, scored revision 20%;
all three required, each >=80% and total >=80%. No missing-component redistribution.
Scores round to two decimals. Consistency is the share of the newest five receipts that
meet the component threshold. Less than 80% consistency or a repeated exact misconception
label in two distinct receipts caps mastery below threshold. Configuration can change
weights, thresholds, windows, repeated-label limit, review interval and retention half-life.
The active policy version is returned with every projection; old grading receipts retain
their original grading-policy version. Reprojection never rewrites historical grades.

Study completion/opening, self-reported confidence, personal mistakes and ungraded review
do not create earned mastery. Demonstrated mastery is distinct from estimated retention.
Estimated retention = evidence score × 0.5^(civil days since successful assessment /
policy half-life), labelled an estimate, never measured cognition. Last successful graded
evidence proposes a review after seven civil days under the default proposal. Ungraded
review does not reset earned evidence age. No adaptive M06 reminder engine is claimed.

Six labelled/icon states: not-started grey; learning blue; needs-practice orange; mastered
green; weak red; revision-due purple. Weak assessed results/repeated misconceptions take
priority; mastery requires all component/consistency gates and approved policy. Due review
changes the display state without erasing demonstrated evidence. Subject state aggregates
its source topics; missing required topic evidence prevents invented subject mastery.

Internal recommendation storage accepts only bounded provider/model-labelled advice and
expected memory revision. It cannot grade or change policy. Stale replies after edits or
optional deletion fail; UUID reuse is content-bound. M04 will call this adapter after its
own consent/provider/context checks. No provider call, private retrieval or invented AI
advice occurs in M03; actual browser evidence fixtures are explicitly synthetic.

## Actual APIs and UI

All paths below are /api/v1-prefixed, revocation-checked and subject to the shared owner
quota. Strict bodies reject owner/role/score/earned-state injection. OpenAPI lists them.

| Method/path | Behavior |
|---|---|
| GET/POST /memory-maps | Own list / UUID-idempotent versioned creation |
| GET/PATCH /memory-maps/:id | Complete graph/progress snapshot / revisioned title correction |
| GET /memory-maps/:id/topics/:topicId | Full own details and bounded evidence window |
| PUT/DELETE /memory-maps/:id/topics/:topicId/personal | Revisioned optional correction/deletion; assessed evidence retained |
| GET /memory-maps/:id/topics/:topicId/evidence | Complete scored archive in 100-item pages |
| GET /memory-maps/:id/history | Content-free action timeline in 100-item pages |
| GET /mastery-policy | Approved version or clearly unapproved proposal |
| PUT /admin/mastery-policy | Verified curriculum publisher, immutable version and optimistic activation |

Learning memory is linked at /memory-maps; /memory-maps/:id renders all source content
in a lazy-loaded React Flow graph and an accessible list. Subject groups expand, search
finds topics inside collapsed groups, state/subject/weak/revision filters work, and zoom/
pan/selection expose typed relationships. Topic details show descriptions, prerequisites,
related concepts, mastery/confidence/retention, component receipts/attempts, study time,
last study, misconceptions/mistakes, self-reported revision history, next review, exercises
and next action. Suggestions are labelled application study ideas, never official questions.
No available assessment or AI result is invented when the corresponding engine is absent.

JSON exports contain every node/edge, source/version, policy and progress snapshot. SVG
exports render the complete graph with escaped XML, typed edges, labels and state colors.
Optional notes/session lists are not silently copied into graph exports; personal confidence
and subtopics are included and the UI explains that they are private. Refresh/revisit
retrieves persisted owner data. Editor drafts do not silently refresh on focus/reconnect.
Owner-bound browser requests discard late old-account responses and caches clear on logout.

## Limits

No live grading, production earned progress, external AI mentor, retention measurement,
adaptive reminders, cloud deployment/IAM/index/TTL proof, full-account erasure or production
performance certification is implied. Full-account deletion and future M04/M05/M06/M11
integrations retain their original scope and required gates. Read M03_MEMORY_CHECKS and
the milestone report for executed versus pending evidence.

Dashboard: the latest saved owner map supplies real demonstrated-topic/weak/revision
counts and a prerequisite-aware next action, deep-linked to its topic details. Empty
learning results remain empty; a self-reported session cannot create mastery. Roadmap
Kanban uses explicit 50-card pages per status so large curricula remain responsive; all
tasks remain stored, reachable with More/Fewer controls and included in full exports/print.
