# M02 roadmap checks — 2026-12-04

Status: M02 local acceptance and protected publication/CI/integration/remote-tag gates passed. No M02 completion tag or M03 progression.

## Executed checks

The final unit/integration run passed 184 cases (142 unit, 42 real Firebase integration).
Covered API/contracts V8: 99.72% statements, 99.89% lines, 98.99% functions, 97.52%
branches. Existing 90% thresholds remain. All nine Chromium journeys pass with the final
UI/quota fixes and restored pinned browser: 193 total functional cases. Type/lint/format/build, whitespace and secret checks
pass. Foundation integrity and 28 source/state mutation guards plus two tracked-path
guard cases pass. Static counts vary with repository documentation/link count and are
not runtime evidence. Fresh audit: zero runtime findings; zero high/critical overall,
14 moderate development-tool findings retained as KI-011. No dependencies were added.

## Functional and security evidence

Calendar/scheduler cases cover civil leap dates, both US DST transitions, IANA-local dates,
per-weekday budgets, weekly/date rest, overlapping commitments, splitting, task/course
DAGs and cycles, prerequisite same-day sequence, deadline/order priority and infeasibility.
The compiler retains every selected programme topic and original ID. Weak/strong and
provided difficulty affect estimates explicitly; overridden/admin estimates retain their
base. Weak-area derived minutes are not silently capped. Explicit exclusions remain
records, require acknowledgment and do not satisfy prerequisites. External source
prerequisites require review. Zero budgets expose unscheduled work rather than dropping it.

Current source import is all 40 courses, 163 CLOs and 778 outline segments. Source hashes,
page anchors, programme coverage, four glyph corrections and conservative 149-ID legacy
crosswalk are checked. The historical adapter retains all 149 original terms and no
invented CLOs. Template original 53-day windows and arbitrary date scaling are tested;
it remains separate from the active two-part NSCT framework. Generic immutable publication
accepts explicitly unknown administrator page/hash metadata, rejects forged source
provenance and requires signed verified capability plus atomic audit.

Real emulator tests cover owner isolation on plan/task/proposal/history operations, denied
browser access, strict protected-field rejection, create/idempotency conflicts, one winning
revision race, prerequisite completion, immutable completed records/allocations/history,
pause/resume/archive, fresh duplication and atomic 50-plan quota including archives.
Oversized persisted records fail before Firestore's document ceiling. Proposal creation
does not change dates; approval atomically checks owner/base revision/expiry, applies
once and rejects stale, expired, missing or incompatible versions/programmes. Self-reported
completion adjusts remaining counts without silently rescheduling or awarding mastery.
History remains append-only; newest 100 events/ten proposals are bounded responses.

AI tests exercise the actual selected-provider recommendation adapter with synthetic
transports and a local HTTP protocol fixture. Verified email, plan-specific consent and
saved encrypted connection are mandatory. Prompt inspection proves only the bounded
objective, programme, public course IDs/names and selected weak/strong/priority IDs are
sent; names/email/institution, private custom tasks, dates/hours, files, conversations and
assessment records are not automatically transmitted. Injection-like objective data,
malformed JSON, duplicate/unknown course IDs, changed/disconnected provider, vault failure,
timeout/provider failure and outage fallback are covered. The model cannot remove topics,
choose dates/queries/tools or award scores. Owner request hashes, pending/failed reuse,
successful advice caching, concurrent quota reservation, midnight cooldown, daily cap,
full saved-plan quota and corrupt counters are tested. No automatic paid retry occurs.
Rescheduling reuses saved advice without another provider request.

## Browser acceptance scope

The suite includes all six earlier auth/AI/pattern/preferences journeys plus three roadmap
journeys: manual plan creation/persistence/reload/completion and approval; current-source
coverage/exclusion/infeasible/reordering; and verified selected-provider hybrid creation
through the real server HTTP fixture, saved advice and subsequent proposal reuse.
It exercises all seven views, keyboard Earlier/Later and actual drag-and-drop, pause/resume,
duplicate/archive, cross-account access, desktop/mobile axe WCAG 2/2.1/2.2 AA and overflow,
escaped standalone SVG download and headless browser print-to-PDF containing full tasks.
Synthetic desktop/mobile screenshots and PDF are ignored under .local/qa. Desktop task
cards, full PDF text and mobile graph were inspected. The graph scrolls within its own
viewport, with zoom controls and an accessible subject list; the page has no horizontal
overflow. A focused source-roadmap rerun also passes after capturing the graph region. No sensitive records or originals are published as evidence.

## Failures found and corrected

Browser checks exposed missing pending feedback on completion, undersized touch targets,
newly saved proposal cache delay and stale proposal cache after cancelling an editor.
The UI now shows server-confirmed pending feedback, accessible targets and authoritative
validated saved proposals immediately; approval still requires an explicit action.
Fresh-emulator requests also contended on the same API quota document. Per-key local
serialization reduces that contention; the original Firestore transaction still governs
all replicas. Unit cases verify ordering, independent owners and failure release; a real
integration case uses two independently constructed service instances and proves the
shared limit still admits only two of eight concurrent requests. No timeout, assertion,
coverage threshold or quota was weakened. Browser cache disappearance after environment
resume was an unexecuted check, resolved by reinstalling pinned Chromium v1255.

QA initially collided with running development emulator ports. Development services/logs
were preserved; firebase.qa.json isolates Auth 9299, Firestore 8280/WebSocket 9250,
Storage 9399, hub 4410 and logging 4510; web/API/provider use 5183/3101/8181. Tests
discover those hosts, use APP_ENV=test/demo project and synthetic vault/provider keys.
Ignored runtime logs are excluded from source-artifact checks without deletion. A separate
Git-index guard rejects forced tracking of private/generated paths and has negative cases.

## Explicit limits and later dependencies

No real vendor/account evaluation, cloud IAM/rules/index/TTL deployment, email/OAuth
production validation, paid resource activation, performance/load or cross-browser release
certification was executed. The build retains a 632.32 kB raw/189.80 kB gzip main chunk
warning; no measured mobile LCP or production performance claim. Scheduling is a bounded
deterministic heuristic, not a proof that no alternative ordering could fit every DAG.
Provider four-protocol support does not promise every model is compatible. Seven-day AI
reservation expiry is stored metadata; cloud TTL/deletion enforcement remains unverified.

Diagnostics and automatic failed-assessment integration are M05 dependencies; proposal
reason=assessment and preservation boundaries do not implement an absent gradebook.
Assessed mastery/evidence graph is M03, mentor retrieval M04, broad administration UI M09
and deployed readiness M11. Current NSCT overall pass/combined score/exact count/date/
integer rounding are not invented. Print PDF uses the browser workflow; image export is
standalone SVG, not PNG or a new native converter. These limits are retained in traceability.

## Verified M02 release — 2026-12-04

Protected PR #7 integrated develop at 5d840a0ba2191cd4c2189ee14fbd0717eead3a1a;
PR #8 promoted main at 59dda292325d5c49c67078a352439d4fe0d59ca6. Feature push/PR CI
47365656637/47365668539 and develop push/promotion PR CI 47366452641/47366505688
passed. [Exact main CI 47367205582](https://github.com/Wa-codefrop/Full-stack-AI-powered-website/actions/runs/47367205582) passed. The main tree
1e8c8e3e0113e2a17f1a00d12f519d30ccdaa99e matches the tested e63fce2 source exactly.

Annotated milestone-02-complete object 3c4c2f4e0e01470390788fa23a74ec11e952103e was pushed and
remotely verified; its peeled target is that exact main commit. No completion tag was
created before these gates passed. .project/verified-milestones.json records full evidence.
Branch protections were reread: main/develop foundation check app 15368, PRs, zero
external approvals, admin enforcement and force/deletion blocks retained (ADR-006).
This post-tag documentation checkpoint records prior external evidence, not its own SHA.
M03–M12 remain Not Started; real vendor/cloud/diagnostic/assessment dependencies remain
explicit. No deployment, paid activation or production readiness is claimed.

Post-tag negative-fixture correction: after M02 became genuinely Complete, the old test
that only set Complete no longer represented invalid state. It now advances to an
unverified milestone and claims Complete. The unchanged validator must reject it. All
28 integrity guards and two private-path cases remain required; no checks are skipped.
