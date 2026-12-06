# M05 checkpoint session checks — 2026-12-06

Status: final acceptance passes 586 unique cases: 369 unit + 204 Firebase integration +
13 Chromium. This adds 39 cases (16 unit + 23 integration). Backend 573 passed in 131.85
seconds; full browser 13 passed in 2.0 minutes, exit zero, including the deterministic
mixed-case map-ID regression. First full acceptance passed 585 cases before the map-ID
compatibility fix; both post-fix full runs passed 586. Cases are counted once, not per run. Type/lint/format/build and strict extra test typing pass. No M05 completion claim.

Tests exercise approved exact snapshot material, private key/seed separation, owner-map/
source/topic/prerequisite binding, verified creation, incompatible/privileged fields,
UUID/default/revision rules, saved exact responses/flags and deadline-preserving reload.
Actual Firebase identities, shared reviewed publication and owned M03 maps verify the
complete API boundary rather than a client-selected grade/configuration.

Manual final edits, exact retries, immutable backend objective marks, pending practical
review and unchanged M03 evidence are checked. Automatic/manual submit, save/submit and
same/different UUID creation races run across independent repositories; controlled real-
database interleaving tests the lost-create lookup. Deadline reads/late submit ignore
unsaved answers; a rejected late save still commits expiry. Quota/update bounds allow
final submission and history/replay. Cursor/history and private operations stay owner-
scoped even for signed publishers. Issued sessions survive source/definition/map loss.

Corrupt public/private/result/quota records and orphan material fail closed. Oversize
paper fails without consuming quota. Direct Firestore reads/writes to session, material,
submission, replay and quota records are denied for anonymous/owner/publisher contexts.
Five runtime operations are documented. No assertion/timeout/coverage gate was weakened.

Development findings: strict extra test typing caught unknown JSON-body helpers passed to
Supertest; explicit object types fixed the test helper. Review found that lowercasing a memory-map UUID could target a different opaque M03
record. The service now preserves the exact existing ID. A real uppercase owned-map
regression verifies issue/read/retry and rejects rebinding the same session UUID to its
lowercase spelling. The aggregate byte test uses individually valid frozen questions;
no expectation was relaxed. Logs stay ignored under
/tmp/competencyprep-m05-sessions-*. Private development records remain untouched.

Remaining/unverified: practical evaluator/result provenance and consent, M03 receipts and
actual mastery/remediation/unlocks, legacy mocks/Part B AI denial/double evaluation/
moderation, content reports and exam/checkpoint UI. A pending checkpoint submission is not
a completed practical assessment, trusted memory update or model-quality proof.

Final backend coverage: 99.02% statements, 96.87% branches, 98.97% functions, 99.26% lines.
Session policy/routes/contracts 100%; service 96.96% branches/100% lines; repository 93.33%
branches/97.36% lines. The existing 90% thresholds remain unchanged. Type/lint/format/build
and strict test typing pass after the correction. Foundation 3929/30 negative-private
artifact guards, secret scan and high-severity audit pass; 14 moderate tooling findings
remain in the unchanged lockfile. Known compiler/chunk warnings remain; main 699.83 kB
raw/206.59 kB gzip, no performance or cloud-readiness claim. No app/package edits occurred
during either browser run; private development records were not accessed.

Final QA services shut down cleanly; no preview restart/private-record inspection was needed.

Implementation ce50351 matches remote/tree and exact push/PR CI 47640815110/47640820014
passed. A test-only follow-up guarantees a mixed-case UUID by using a valid leading hex
A rather than relying on random hex letters. Application code is unchanged; full 586-case
local acceptance reran successfully with the same thresholds. Verify the follow-up's own
exact remote/CI proof externally; no partial milestone tag or main promotion.
