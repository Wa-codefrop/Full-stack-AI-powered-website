# M05 checkpoint grading core checks — 2026-12-06

Status: local acceptance passed after the exact-Unicode correction: 351 unit +
159 Firebase integration + 13 Chromium = 523 unique cases, including 77 new checkpoint
cases. Final backend run: 510 passed (86.99 seconds); full browser: 13 passed (1.6 minutes),
exit zero. Type/lint/format/build and strict extra test typing pass. No M05 completion claim.

Overall coverage: 98.96% statements, 96.88% branches, 98.59% functions, 99.24% lines.
New checkpoint grading and contract modules each measure 100% in all four metrics.
Existing 90% thresholds, assertions and timeouts remain unchanged. Foundation passes
3,881 assertions plus 28 negative and two tracked-artifact guards; tracked-file policy,
secret scan and high-severity dependency gate pass. The unchanged lockfile retains 14
moderate tooling findings; no dependency update. Known chunk/compiler warnings remain;
main 697.42 kB raw/206.22 kB gzip, no production performance claim.

Tests cover verified curriculum-publisher authority; explicit defaults and bounded strict
inputs; exact curriculum, bank, question, rubric and topic membership; reviewed one-mark
objective material; malformed/duplicate/version-conflicting references and normalized
prompts. Calculation revalidates pinned material and does not mutate source records.

Objective checks cover 60/80/100% boundary behavior, changed administrator threshold,
exact-set multi-select, missing/empty answers and incompatible/unknown responses. Practical
checks cover exact integer weighting and threshold equality, per-criterion minima despite
a 95% aggregate, 99.75% below a 100% threshold, missing/extra/duplicate criteria, invalid
levels, fabricated/blank/out-of-range quote spans, untrimmed Unicode/UTF-16 evidence,
honest level-zero blank work and human/AI attribution. Question/rubric/response bindings
and duplicate evaluation IDs reject reuse. Every practical must pass independently;
programming submissions stay inert text. Pending or passing calculations never award mastery.

Initial unprivileged unit regression hit EPERM on existing HTTP test listeners; the
socket-enabled rerun passed all 350 cases without assertion/timeout changes. The temporary
QA config and matching browser cache were absent after the session interruption; the
config was rebuilt from tracked firebase.qa.json with absolute local paths and the pinned
Playwright browser was restored successfully. These are environment setup findings, not ignored
product failures. Existing development web/API/emulator ports were already stopped
on this resume; no private records were inspected or development processes stopped.
Isolated QA passed and shut down cleanly. No app/package edits occurred during browser
QA. Local logs stay under /tmp/competencyprep-m05-checkpoint-*.

Not implemented/proven by this core: checkpoint publication/approval audit, student issue/
submit APIs, trusted evaluation persistence or provider orchestration, durable grading/
M03 evidence receipts, actual corrective lessons/unlocks or checkpoint UI. There is no
new grading/score API, database write or live provider request. Quote alignment does not
prove semantic grading quality. See CHECKPOINT_GRADING.md and M05_IMPLEMENTATION_PLAN.md.

Final-review finding: UTF-8 digest encoding would replace different lone surrogate code
units with the same replacement bytes. The binding now hashes exact UTF-16LE, consistent
with evidence offsets; a dedicated case distinguishes lone surrogates, replacement glyphs,
whitespace and canonically equivalent but different Unicode strings. This is a response-
binding correction, not a claimed break of SHA-256. No source response is normalized.

Final static review preserves the checkpoint outcome as an explicit literal union rather
than widening it to string. Type/lint/format/build reran; emitted grading/contract JavaScript
hashes match the fully tested bytes, so this type-only edit changes no runtime behavior.
