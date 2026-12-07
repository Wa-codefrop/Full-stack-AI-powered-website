# Offline NSCT Part B calibration worksheet

This prepares the remaining M05 calibration gate. It makes no provider calls, reads no
database, changes no student result and cannot authorize milestone closure. Real live
Claude/Gemini evaluation and genuine independent human labels remain unexecuted.

The supplied SRC-10 PDF page21 asks two faculty to mark30–50 pilot scripts, compare judge
levels per criterion and aim for70% exact agreement /95% within one level. Thresholds,
criterion IDs and sample bounds are read from the pinned source-reviewed
data/exams/nsct-2027-framework-v1.json. Source data is not permission for paid calls.

## Collect observations when the owner is ready

1. Freeze a reviewed task, rubric, judge version and exact provider/model pair. Select
   a pilot before inspecting its scores. Keep every selected script, including failures;
   do not drop disagreements or pool model/prompt revisions to improve a percentage.
2. Two genuinely distinct faculty score each anonymized prompt independently using the
   pinned rubric. H1/H2 are stable anonymous scorer slots across the whole pilot. Keep
   original rubric/evidence sheets privately; the calculator cannot prove independence
   or distinguish two entries made by one person. Names/institutions are excluded.
3. Once bounded live evaluation is authorized, obtain two fresh observations on the
   same scripts through the protected workflow. Extract integer C1–C5 levels computed
   by gradePromptRun from each observation's indicator/quote evidence. Never import a
   model's self-assigned marks, averaged levels, moderated scores or generated answer.
   Both runs and both human judgments must remain separate. The live request IDs and
   actual model/judge versions must match the private review record.
4. Record only anonymous script IDs, scorer levels, run IDs and model/judge versions in
   the JSON below. The original scripts, quotes and notes stay in private authorized
   storage. Do not build a production-data export to populate a development fixture.
5. Run the offline calculator and review every criterion/pair, underlying disagreements,
   sample coverage and original evidence. Adjust reviewed indicator wording where
   appropriate, issue a new version and evaluate it separately. Retain prior results.

Run from the repository root; keep inputs and reports under ignored .local:

```bash
python3 scripts/assessment_calibration.py .local/calibration/pilot.json > .local/calibration/report.json
python3 scripts/test_assessment_calibration.py
```

The first command requires an existing input file; it does not create a pilot or infer
human ratings. Exit0 means a valid report was computed, including reports with failed
targets or an incomplete sample. Exit2 means malformed/oversized input. Read the actual
measurements; command success is not an acceptance decision. No raw input, filenames,
script/run IDs or model values are printed in errors or the aggregate report.

## Input schema and synthetic example

Input is UTF-8 JSON, at most1 MiB. All objects reject extra/duplicate fields. One to50
scripts may be analyzed; fewer than30 always reports an incomplete pilot. Script IDs
must be anonymous script-NNN aliases. Both H1/H2 and exactly two AI runs are mandatory.
All five integer levels must be0–4; booleans, fractions, strings and omitted criteria
are rejected. Run IDs must be distinct UUID strings across the whole file. Each run
slot must retain its provider/model/judge version across every script. One file pins a
single task ID/version; use separate files for other tasks or descriptor revisions. Two different
model slots are supported; the report discloses when both slots use the same model.

This one-row example is explicitly synthetic and incomplete, not human evidence:

```json
{
  "schemaVersion": 1,
  "evidenceKind": "synthetic",
  "task": { "id": "synthetic-task", "version": "fixture-v1" },
  "rubric": { "id": "nsct-2027", "version": "framework-v1" },
  "scripts": [
    {
      "scriptId": "script-001",
      "humanLevels": {
        "H1": { "C1": 2, "C2": 2, "C3": 2, "C4": 2, "C5": 2 },
        "H2": { "C1": 2, "C2": 2, "C3": 3, "C4": 2, "C5": 2 }
      },
      "aiRuns": [
        {
          "runId": "00000000-0000-4000-8000-000000000001",
          "providerId": "synthetic-provider",
          "model": "synthetic-model",
          "judgeVersion": "fixture-v1",
          "levels": { "C1": 2, "C2": 2, "C3": 2, "C4": 2, "C5": 2 }
        },
        {
          "runId": "00000000-0000-4000-8000-000000000002",
          "providerId": "synthetic-provider",
          "model": "synthetic-model",
          "judgeVersion": "fixture-v1",
          "levels": { "C1": 2, "C2": 2, "C3": 3, "C4": 2, "C5": 2 }
        }
      ]
    }
  ]
}
```

Use evidenceKind observed-pilot only for actual collected observations. This is an
operator assertion, not authenticated provenance. Relabelling synthetic input does not
turn it into a real pilot: evidenceAuthenticityVerified and milestoneClosureAuthorized
remain false in every report. No synthetic input is committed as a completed pilot.

## Measurement and interpretation

The report gives H1:H2 as a baseline and AI1:H1, AI1:H2, AI2:H1 and AI2:H2 separately.
For each pair, each criterion has N comparisons, and the aggregate has5×N. Exact means
identical levels; within one means absolute difference≤1. Percentages are displayed to
four decimals, but target decisions use integer counts before rounding. There is no
averaged human ground truth, weighted denominator, dropped criterion or invented official
rule requiring a combined pass. Per-criterion results reveal weaknesses hidden by a good
aggregate. AI-to-AI differences over one level are counted separately for review.

inputSha256 binds the parsed anonymous observations and metadata independent of JSON map
key order; frameworkSha256 binds the source rubric/targets. Neither digest authenticates
labels or proves that a live request occurred. The report omits the imported identifiers
and provider/model strings; retain the private input separately to identify the exact
configuration. Recheck schemas, quote/source fidelity, fairness, privacy/terms and live
usage through their existing gates. These arithmetic checks do not prove semantic model
quality, locked-client security, complete fairness, cloud readiness or M04/M05 closure.
