# M05 persistent publication checks — 2026-12-05

Status: local verification passed. M05 remains In Progress; no completion tag, main
promotion or deployment. ADR-010 retains deferred real Claude/Gemini verification.

44 new cases: 20 unit/policy/contract and 24 real Firebase/HTTP/rules integration cases.
Final backend 385 cases =254 unit  + 131 integration. All 13 existing Chromium journeys
passed against the same application code: 398 unique functional cases in total.
The initial full run passed 383 backend  + 13 browser (396); two direct public-contract
cases and stronger replay/replica assertions were then added, and the backend was rerun.
Browser cases are counted once. No app/package edits occurred during their run.

Final overall coverage: 99.42% lines, 97.12% branches, 99.17% statements, 98.58% functions.
New publication policy/service/routes and assessment public contracts have 100% branches;
repository 98.52% lines/95.91% branches. Original 90% thresholds remain; all critical
assessment modules exceed them. Type/lint/format/build, strict additional test typecheck,
all 3,837 foundation checks, 30 negative/private-artifact guards and secret scans pass.
Public preview health, runtime OpenAPI (all seven paths/write-only keys) and isolated QA
port cleanup also pass.
Current build retains known chunk/compiler warnings: main 691.01kB raw / 204.62kB gzip.

Verified actual Firebase identities: student, another student, verified assessment
publisher, unverified publisher and curriculum-only publisher. Missing/insufficient scope
fails401/403 before content access. Strict input rejects owner/reviewer/score forgery,
missing/invalid UUIDs, unsupported official provenance, invalid keys and bad source IDs.
Course/topic/curriculum version membership and subjective rubric kind/topic/version
bindings pass. All ten objective/subjective formats have validated definitions; no code
execution or subjective grading is implied by persistence.

Tests verify keys/explanations stored separately, metadata-only responses, no-store,
content-free atomic audit, exact same/new UUID replay without a second audit, conflicting
payload/resource/operation UUID reuse, immutable corrections/new versions, canonical key/
reference ordering, normalized duplicate stems and complete mixed-bank counts. Independent
repository/service instances converge on one immutable publication/audit and one winner
for a duplicate-stem race. Missing/cross-source/duplicate refs create no partial bank/audit.

Pagination, missing IDs, invalid cursor/query injection and missing public question preview
are checked. Corrupt keys, missing/orphan key records, invalid versions, bank metadata,
replay state, broken rubric dependencies and wrong catalogue versions fail closed. Direct
Firestore reads/writes are denied to anonymous students and signed publishers across all
new collections, including private keys. All fixtures are synthetic and cleanup is scoped
to their own records; original development services/data remain intact. No key configuration,
provider call, dependency installation, paid activation or cloud access was needed.

Earlier findings: strict fixture schemas caught full rubric/question objects being used
where only {id,version} references were allowed; fixtures were corrected, validation retained.
Additional test typechecking caught overly narrow UUID inference and unknown Supertest
body typing; annotations were corrected. The first global coverage run exposed missing
direct public-contract assertions (84.21% contract branches) despite passing functional
cases. Added real duplicate-selection and inconsistent-metadata boundary cases; final
contract coverage is 100%. No assertions/timeouts/coverage thresholds were weakened.

Not proven/implemented: full authored content bank, publisher UI, authenticated student
attempts/timers/submission races, assessed memory/mastery, Part B AI lock/evaluation/
moderation, live vendor quality or production IAM/backup/performance. Source configuration
index exemptions are not deployed cloud indexes. Local logs remain under ignored /tmp/
competencyprep-m05-bank-*; raw logs and credentials are not committed. API/storage details
are in ASSESSMENT_PUBLICATION.md and remaining scope in M05_IMPLEMENTATION_PLAN.md.
