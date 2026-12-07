# M05 final engine checks — 2026-12-07

Status: local feature/security/regression acceptance passed. M05 release closure remains
In Progress; local passing fixtures do not establish real-provider quality. ADR-010 defers live keys/quality and M04 closure.
The source's human calibration pilot remains unexecuted and is not replaced by fixtures.

Implementation and limits: ASSESSMENT_EVALUATION.md / NSCT_PROMPT_EXAMS.md.

## Coverage of the remaining scope

| Scope | Actual evidence |
|---|---|
| Objective scoring / all formats / keys / timer and UUID races | Existing assessment-bank, assessment-attempt, checkpoint-publication/session/grading suites retained; programming stays text only |
| Trusted practical evaluation / immutable provenance | m05-evaluation integration + checkpoint-grading unit; exact response/rubric/quote binding, consent and authorized distinct human review |
| Atomic M03 receipts / gated mastery / correction | m05-evaluation + checkpoint-memory-gates; approved policy/revision/consistency preserved, stricter gates cannot be bypassed by high raw percentages |
| Corrective roadmap proposals | Actual failed result, own exact roadmap/source/topic, deterministic practice task, pending proposal and existing approval path; no automatic schedule application |
| Historical100 / active NSCT separation | legacy-mock unit + existing NSCT assembler/cognitive-GA fixtures; all ten exact historical quotas, full coverage or rejection |
| Prompt task/writing/AI denial | m05-evaluation + prompt-grading; private task release, atomic outbound lease/writing fence, thirty-minute phase and original150-minute linked cap, no late edits |
| Part B grading/moderation | Two independent recorded calls, exact indicator quotes, code arithmetic, confidence/disagreement/borderline/private random sample, distinct authorized human material read/moderation |
| Diagnostic and subjective practice | Server-only summary in preferences with receipt; user edits preserve it; rubric feedback stays practice/mastery-ineligible |
| Question proposals and content reports | Capability/consent/source validation, unreviewed drafts, issued-question ownership, bounded revisioned publisher dispositions |
| Browser / accessibility | assessments.spec plus all prior Chromium journeys; autosave/reload/flags/navigation/review/report/consent/AI lock; keyboard/mobile/dark/axe |

## Final local results

665 unique functional cases passed: 649 backend cases across33 unit/API/Firebase files and
16 Chromium journeys. The earlier complete635-backend/16-browser run passed; after later
M05 changes the complete649-case backend and the three affected browser journeys passed
again. Repeated runs are not additional cases. Final logs are
/tmp/m05-release-backend5.log (649 backend) and /tmp/m05-release-browser7.log (M05 browser);
/tmp/m05-full-acceptance2.log records the full16-journey regression.

The final backend source passed649 cases, including a last-success/revision-time regression
for failed stricter checkpoint gates. The final browser rerun separately verifies multiline
question/answer/evidence indentation and rubric feedback. No app/package files were edited during Chromium QA. The persisted
legacy test covers100 answers, exact ten-course quotas, configured25% practice penalties,
private keys, original server expiry and owner isolation.

Global coverage: lines98.96%, branches96.33%, statements98.68%, functions98.46%. Existing
90% global thresholds were retained. New security/business modules exceed90% branches:

| Module | Branches |
|---|---:|
| Shared writing/outbound AI gate |94.73%|
| AI job limits/cache/leases/configuration fences |95.74%|
| Trusted checkpoint evaluator |92.30%|
| Atomic memory receipts / stricter checkpoint gates |94.11%|
| Written-practice evaluator |96.96%|
| Prompt writing/evaluation/moderation |93.75%|
| Source-backed prompt arithmetic |94.91%|
| Content proposals/reports |94.73%|
| Corrective roadmap proposal adapter |100%|
| Canonical new-record integrity digest |100%|

Build/typecheck, strict additional test typing, ESLint, formatting, whitespace, foundation
static integrity/negative/artifact guards, secret scanning and the npm high-severity gate
passed. The dependency lockfile is unchanged. The existing14 moderate tooling advisories
remain; no high/critical advisory failed the gate. No dependency upgrade/install was made.
Main frontend build:737.25kB raw /217.14kB gzip before the final whitespace-only UI change;
existing chunk/compiler directive warnings remain. This is not a load/LCP measurement.

Browser evidence covers answer/flag autosave, navigation/reload, immutable review/private
keys, question reporting, practical grading/receipt links, required policy/revision limits,
plain-text prompt persistence, AI denial, two evaluations/evidence, keyboard, dark/mobile,
no horizontal overflow and zero axe violations. Synthetic screenshots are ignored under
.local/diagnostics/screenshots. A locator was corrected to match an explanation embedded
in a criterion list; assertions were not removed to hide a product failure.

New-record hashes sort JSON map keys recursively without changing array order or exact
text. Published task descriptors, writing snapshots and new final results therefore survive
map-order changes; legacy attempt hashes/foreign M03 IDs remain unchanged. A regression
explicitly preserves lone-surrogate/emoji/whitespace distinctions.

## Repository gate

Implementation3f9f7ab1abf545c91ee3274a1d28ae24e19454ac and remote tree
c8a5efc2a856f0f86e34a95c8ecd48c6608e7f32 match the reviewed local source. Push
[CI47700277669](https://github.com/Wa-codefrop/Full-stack-AI-powered-website/actions/runs/47700277669)
and [PR CI47700283033](https://github.com/Wa-codefrop/Full-stack-AI-powered-website/actions/runs/47700283033)
passed. The complete CI run confirms649 backend cases across33 files and16 Chromium
journeys at that exact implementation head; the earlier403 policy cases are included
in649, not additional cases. Private filtered source log: /tmp/m05-ci-code-push.log.

Main/develop protections were rechecked:0 required external approvals, administrator
enforcement and foundation required. PR16 carries the full implementation and subsequent
documentation evidence. Verify its current head/checks, normal protected merge and develop
CI externally. No completion tag or main promotion while required external closure proof
is missing. GitHub metadata remains authoritative for subsequent documentation/merge
commits; this snapshot does not self-embed its own commit SHA.

## Deliberately unexecuted external checks

No real Claude/Gemini/provider request, paid activation, public deployment, cloud IAM/index
application, production backup/restore, locked-client certification, human screen-reader
review or30–50-script/two-human source calibration was executed. Automated axe/keyboard
checks do not prove every assistive technology. Semantic model fairness/quality, account
terms and real token usage remain unverified. Production readiness is not claimed.
