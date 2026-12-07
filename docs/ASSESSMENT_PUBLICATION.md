# Versioned assessment publication — local implementation

M05 now persists reviewed question, rubric and bank versions. The source-backed assembler
and deterministic calculator remain in ASSESSMENT_ENGINE.md. This is publication and
metadata access. Timed-practice APIs are documented in ASSESSMENT_ATTEMPTS.md;
the student exam UI remains future work.

## API and permissions

All paths below are under /api/v1 and require a revocation-checked Firebase token and
the ordinary atomic per-user rate limit. Publication and publisher metadata reads require
verified email plus the signed assessment:publish capability. curriculum:publish and
operations:read alone grant no assessment authority. No role-grant endpoint is added.

| Method/path | Input | Result |
|---|---|---|
| POST /admin/assessment/question-versions | curriculum {id,version}, question, reviewed:true; objective key and explanation only for objective kinds | Publication metadata only |
| POST /admin/assessment/rubric-versions | curriculum {id,version}, courseId, topicId, versioned rubric, reviewed:true | Publication metadata only |
| POST /admin/assessment/bank-versions | id,version,title,curriculum,questions:[{id,version}],reviewed:true | Bank metadata/counts only |
| GET /admin/assessment/question-versions/:id/:version | Validated identifiers; publisher capability | Metadata only, even for publishers |
| GET /admin/assessment/rubric-versions/:id/:version | Validated identifiers; publisher capability | Metadata only |
| GET /assessment-banks | limit 1–50 (default 20), optional 64-hex document cursor | Authenticated shared published metadata and nextCursor |
| GET /assessment-banks/:id/versions/:version | Validated identifiers | Authenticated shared published metadata |

POST requires an Idempotency-Key UUID. First publication returns 201; exact replay returns 200
without another audit. Unknown fields/review impersonation/client score or owner fields
fail 400. Missing references return 404, changed immutable versions or UUID reuse conflicts 409,
invalid stored content 503. The default 64 KiB body limit remains. Runtime OpenAPI documents
these routes and marks objective key/explanation fields write-only. Metadata responses
never contain prompts, options, keys, explanations, reviewer identities, hashes or UUID
bindings. There is no public question-preview or private key-read API. no-store applies.

Question kinds: single/multiple/true-false/scenario/code-output/debugging, plus
short-answer/practical/programming/interview with pinned rubric references. Programming
content remains inert text; nothing is executed. Every publication explicitly acknowledges
review, including ai-assisted-practice. This records the signed editor's review, not an
independent approval or automated factual-accuracy guarantee. Official previous-paper
provenance is not accepted. Real provider verification remains deferred under ADR-010.

## Integrity and persistence

Service validation resolves the exact immutable curriculum and checks course/topic
membership. A subjective question additionally requires a published rubric matching its
kind, course, topic and curriculum version. Banks pin 1–250 unique question IDs/versions
and require all references in the same curriculum. No missing reference is silently omitted.
A bank may contain only one version of a question. The bound applies to one manifest;
it does not claim a complete reviewed question bank has already been authored.

Repositories use Firestore transactions for immutable publication, the actor/UUID/content
binding, normalized-stem claim and a content-free audit event. They recheck publisher
capability. Same-version changed content cannot overwrite history; corrections need a new
version. Same-identity new question versions may retain a stem, while another question ID
cannot claim that normalized stem in the same curriculum version. Normalization handles
NFKC/case/whitespace only; semantic ambiguity still needs editor review. Bank reference
ordering and multi-answer key ordering are canonicalized for replay.

Public question definitions and private objective keys are separate documents with private
integrity digests. Rubric references are revalidated on reads; missing/corrupt keys, orphan
private records, inconsistent bank metadata and broken replay state fail closed. Atomicity
and cross-replica races are exercised with real emulator transactions. Global published
bank metadata is shared, not student-owned private work. Future attempts must pin these
versions, keep keys private until submission and enforce owner access separately.

| Collection | Stored material/access |
|---|---|
| questionVersions | Curriculum reference, public question definition, trusted review metadata, private digest; service-only |
| answerKeys | Objective key, explanation and matching private digest; service-only |
| assessmentRubricVersions | Immutable scoped rubric, trusted review metadata, private digest; service-only |
| assessmentBankVersions | Immutable reference manifest and safe metadata/counts; metadata API only |
| assessmentPromptClaims | Hashed curriculum/stem identity and owning question ID; service-only |
| assessmentPublicationRequests | Hashed actor/UUID identity, operation/resource/content binding; service-only |
| auditEvents | Actor/action/request ID/resource/version/time/outcome; no material/keys/prompts |

Client Firestore rules continue to deny all access, including publishers. Relevant payload
index exemptions are source configuration only; no cloud indexes/rules were deployed.
The M00 API/database inventories remain immutable design-baseline status documents; actual
runtime routes and this storage supplement distinguish working code from planned entities.
See test-reports/M05_PUBLICATION_CHECKS.md. Owner-bound timed practice attempts now use
these versions (ASSESSMENT_ATTEMPTS.md); trusted mastery/Part B and exam UI remain next.
