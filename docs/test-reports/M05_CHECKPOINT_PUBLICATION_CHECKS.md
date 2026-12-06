# M05 checkpoint publication checks — 2026-12-06

Status: local acceptance passed: 353 unit + 181 Firebase integration + 13 Chromium =
547 unique cases, including 24 new publication cases (two unit, 22 integration). Final
backend run: 534 passed (115.49 seconds); full browser run: 13 passed (2.0 minutes), exit
zero. Type/lint/format/build and strict extra test typing pass.

Overall coverage: 99% statements, 97% branches, 98.65% functions, 99.27% lines. Checkpoint
policy/repository/service/routes and existing grading measure 100% in all four metrics.
The existing 90% thresholds remain unchanged. Foundation passes 3,903 assertions plus
28 negative/two tracked-artifact guards; tracked-file policy, secret scan and high-severity
dependency gate pass. The unchanged lockfile retains 14 moderate tooling findings. Build
retains known compiler/chunk warnings: main 697.82 kB raw/206.32 kB gzip; no performance
or cloud-readiness claim. No M05 completion claim. Tests use only synthetic
source material and Firebase identities; no provider credential/call or production data.

New checks cover verified curriculum authority, protected inspection, metadata-only shared
reads, bounded/default/canonical contracts, UUID content/actor/resource and case binding,
immutable versions, original approval preservation, no duplicate audits and actual
independent-replica/simultaneous conflicting publication. Source/reference/rubric validation
precedes new writes; source loss does not erase previous approvals or exact retries.

Corrupt definition/digest/metadata/approval, malformed or orphan UUID bindings and orphan
audit records fail closed. Pagination omits question references/content and rejects filter/
cursor injection. Direct client reads/writes to definition/request/audit records are denied
for anonymous, student and publisher contexts. Runtime OpenAPI includes all four operations.
No existing assertion, timeout, coverage or security gate was weakened.

Development findings: strict extra test typing caught UUID-template inference and a test
helper that was too narrow to express invalid/defaulted inputs; explicit string/JSON-body
types corrected the helper. Automatic permission review timed out before the first QA
command launched; its allowed one retry started successfully. First acceptance passed
533 backend cases and exposed one fixture that duplicated an ID
across objective/practical requirements, triggering the earlier 400 duplicate guard. The
fixture now uses disjoint references to test the intended wrong-kind 422 rejection; no
expectation was weakened. The rerun passed without application code changes. No app/package
edits occurred during browser QA. QA services shut down cleanly; private development
records were not accessed. No product failure was silenced. Logs remain ignored under
/tmp/competencyprep-m05-checkpoint-publishing-*.

Remaining/unverified: student checkpoint issue/save/submit/timing, trusted evaluator/
result persistence and M03 receipts, actual corrective mentor/unlocks, Part B/legacy mocks,
content reporting and exam/checkpoint UI. Metadata publication is not a working checkpoint
session or proof of semantic/real-model grading quality. No cloud index deploy/paid call.
