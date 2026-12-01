# Handover

Begin with AGENTS.md and verify Git/files before trusting this document. CompetencyPrep
AI is a generic learning SaaS whose current work is M00 architecture only. All student
features remain unimplemented. Requested stack and major boundaries are in
SYSTEM_ARCHITECTURE, DATABASE_SCHEMA, API_DOCUMENTATION and the five ADRs.

Current command: `python3 scripts/verify_foundation.py` (Python >=3.11). There is no
frontend/backend server, npm dependency tree or Firebase emulator configuration to run
at this stage. M01 must introduce and verify those commands and its Auth/rules tests.
Use demo projects and synthetic data; do not provision paid resources for local work.

Continuation order: inspect current branch/status; fetch available remote state; read
CURRENT_STATUS, NEXT_ACTIONS, DEVELOPMENT_MEMORY, MEMORY_MAP, MILESTONES and
requirements; run static verification; resolve M00-SOURCE; inspect required CI/PR/merge;
only then create annotated completion tag and begin M01. Preserve existing work.

GitHub: origin is Wa-codefrop/Full-stack-AI-powered-website, public by owner action.
Integration writes now work; the bootstrap .gitignore commit was verified as
59b98d0ce89c38a650e475ff00b6bb5fa1c9a162. gh is not signed in. Connector APIs can write
Git blobs/trees/commits/refs; public Git fetch can verify exact tree/SHAs locally. Never
force-push, rewrite remote history or expose credentials to work around authentication.
Architecture commit 0478460ce91887740ffa82e9c01502a4e8b8c3f4 is published on the milestone branch
and fetched locally; draft PR #2 targets develop. Verification/continuation commit aae2139ff4139cbf34171d37ce74287f44e0f7c5 is published and fetched;
push run 46730029411 and PR run 46730033199 both passed, including all job steps.
Local/remote branch SHAs matched with a clean tree. Issue #1 tracks source provenance;
branch-policy inspection returned integration 403 (KI-008), so owner-side verification
is required before merge. The milestone remains unmerged/untagged. This subsequent
commit records prior verified evidence; inspect its actual remote SHA/CI independently.

Open gate: direct official syllabus/notification artifact not available. Official PDF/
HTML URLs are registered; indexed page provides supporting curriculum context, but
archive/hash/term-by-term comparison and 2027 examination rule evidence remain open.
Provisional curriculum is faithful to the user brief, not yet an official published
curriculum. Duration/pass/negative marking remain null; practice settings are independent.

Known risks: all runtime security controls are designs, file-isolation platform and
PDF-to-DOCX tooling need proof/licensing, region/privacy/budget need decisions before
real student data, and AI model/SDK compatibility must be rechecked at M04. Existing
code must not be unnecessarily rebuilt later. This handover is not production readiness.

Latest verified complete milestone: none. Next action: obtain official source artifact
and verify branch policy, then finish M00 acceptance/merge/tag gates. All local planning
checks and prior commit CI passed; no application runtime behavior was tested.
