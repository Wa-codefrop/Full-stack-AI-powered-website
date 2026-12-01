# M00 foundation verification — 2026-12-02

Executed locally with Python 3.14.4; no cloud resources or student data.

| Command / review | Observed result | Scope |
|---|---|---|
| python3 scripts/verify_foundation.py | PASS, initial run 1,721/1,721 checks, 0 failures | Required documents/links, 40 sections and numbered subsections assigned, unique requirement IDs, source checksum, curriculum, schema/API inventory, cost/state consistency, narrow secret-pattern baseline |
| python3 scripts/test_foundation_guards.py | PASS, 7 tests | Rejects missing topic, invented official rule, unassigned requirement, false completion, broken link, missing API limit and changed source |
| Official checkout action SHA | Verified using git ls-remote official actions/checkout | v6.1.0 → d23441a48e516b6c34aea4fa41551a30e30af803 |
| Public Git fetch | Verified bootstrap commit | origin/main → 59b98d0ce89c38a650e475ff00b6bb5fa1c9a162 |
| Architecture/security manual review | Design boundaries reviewed; open risks retained | API owner checks despite Admin bypass; split answer keys; deterministic scheduler/grade; private cache; isolated converters; retention/deletion; no paid/deploy activation |

Static check count may grow as reports are added; rerun output is authoritative for the
current tree. Negative fixtures use temporary copies and leave repository data unchanged.
No tests were disabled. No runtime features exist, so no application test result exists.

Not executed: TypeScript/lint/format/build/dependency scan (no application/packages),
Firebase/Auth/Storage emulator integration, frontend/API E2E, accessibility, provider
evaluation, worker isolation, authorized load/ZAP, cloud IAM, restoration/rollback.
These remain future milestone gates, not passing checks. The baseline secret regex scan
does not replace a mature scanner or prove absence of credentials.

Source limitation: supplied brief checksum is verified; every one of its 149 topics is
preserved. Direct official PDF/HTML retrieval failed, so the actual official artifact
and original-term comparison are not verified. Indexed official-page content is supporting
evidence only. Do not label provisional curriculum an official import.

Subsequent executed verification: current-tree static run passed 1,725/1,725 checks,
7/7 negative tests passed and staged whitespace review passed. Published/fetched commit
aae2139ff4139cbf34171d37ce74287f44e0f7c5 matched origin/milestone/00-architecture exactly
with a clean worktree. [PR CI run 46730033199](https://github.com/Wa-codefrop/Full-stack-AI-powered-website/actions/runs/46730033199) and
[push CI run 46730029411](https://github.com/Wa-codefrop/Full-stack-AI-powered-website/actions/runs/46730029411)
both concluded success for that commit. Individually verified PR job steps: checkout,
planning integrity/baseline scan, negative tests, whitespace and job completion.

Draft PR #2 remains open/unmerged. Branch protection read returned integration 403,
so owner-side policy remains unverified (KI-008). No completion tag is created because
source/policy/merge acceptance remains open. This subsequent evidence commit records
prior verified CI; its own final check result is authoritative in GitHub metadata.
