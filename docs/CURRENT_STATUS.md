# Current status — 2026-12-02

Milestone: M00 — Implemented — Awaiting Verification. Branch: milestone/00-architecture.
Last verified complete milestone/tag: none. PR #2 is ready for review into develop; not merged.

Completed this task: read all five scanned pages supplied by the user, retain a local
checksum-verified source archive, transcribe Annexure-A source terms/page references,
and compare all 149 topics/10 weightages. No topics missing/added; 62 topic labels have
equivalent wording differences. The source's Anaytical spelling is explicitly preserved.
M00-SOURCE is resolved for the supplied document; independent issuance authenticity is
not claimed. Page 1 is an NFC IET institutional notice dated November 13, 2026, supporting
CBT, 100 MCQs and tentative January 23–24, 2027 dates. Unknown exam policies stay null.

New evidence: docs/source/HEC_SOURCE_COMPARISON.md and hec-supplied-document.json;
data/curricula/hec-annex-a-source-review-v1.json. Original provisional snapshot unchanged.
Original scan archive is .local/sources/hec-mandatory-competency-test.pdf, excluded from
the public repository; committed transcription/metadata support future handover.

Latest local checks: static verification and all 13 negative guards pass; source mapping,
weights, citations, checksums, unknown-rule protection and honest authenticity labels tested.
Source-review commit 9678b493cbdf8486c99e1e16a20b54b95ffa76eb was published/fetched and matched
local HEAD with a clean tree. Push CI 46738447513 and PR CI 46738466159 passed.
Issue #1 is closed as completed. This subsequent evidence commit records those verified
results without embedding its own SHA. Local checks passed 2,217 assertions and 13 guards.

Repository policy is now verified: main/develop both protected, foundation required from
GitHub Actions for everyone. Owner reports the requested rule settings saved. Detailed
API-vs-owner evidence: docs/test-reports/M00_REPOSITORY_POLICY.md. KI-008 is resolved.

Owner approved ADR-006: required external approvals changed 1→0 on main/develop.
Complete before/after protection JSON comparisons passed, preserving every other field.
Evidence: docs/contracts/repository-policy.json. No independent review is fabricated.

Authenticated gh works outside the restricted network sandbox and supports native tag
publication. KI-009/KI-010 are resolved. Final closure documentation/CI, ordinary PR #2
integration, protected main promotion and merge CI are next. Create/push/verify the
annotated M00 completion tag only after those gates. No M01 implementation, deployment
or paid activation yet.
