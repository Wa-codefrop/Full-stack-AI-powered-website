# M05 offline calibration-tool checks — 2026-12-07

Scope: scripts/assessment_calibration.py and its private anonymous worksheet in
ASSESSMENT_CALIBRATION.md. No application runtime, dependency, API route or credential
setting changed. This is preparation for the existing M05 source-calibration gate.

The baseline is protected PR16/develop48c2bf7ac8926faf7b501636a1ec698745016fd9,
tree885045fc8e05ec3938a1ec691105353de2e4f2bc. Exact develop
[CI47881634695](https://github.com/Wa-codefrop/Full-stack-AI-powered-website/actions/runs/47881634695)
passed649 backend cases and16 Chromium journeys. It was rechecked on this resume;
the calibration branch starts at that verified commit. Main/release tags remain M03.

## Executed checks

python3 scripts/test_assessment_calibration.py passes17 cases, with additional boundary
subcases. These are separate from the existing665 app cases, not new backend journeys.
They cover:

- Inclusive70% exact /95% within-one thresholds with integer comparisons before rounding;
  fixed5×N aggregate denominators and separate per-criterion/pair disagreement evidence.
- Two human slots and two globally distinct AI run IDs; no dropped criteria, duplicate
  scripts, partial rubric or pooled provider/model/judge revisions. Different model slots
  work; same-model use is disclosed. Sample1/29 remains incomplete;30/50 fits;0/51 fails.
- Boolean/fractional/string/out-of-range levels, unknown content fields, bad identifiers,
  duplicate JSON keys, non-finite numbers, invalid UTF-8, deep/malformed and oversized JSON.
- Input digest independence from JSON map order and binding to changed observations;
  report/error redaction of input paths, script/run IDs, model names and input content.
- CLI success/failure from a different working directory with an empty environment;
  synthetic results and imported pilot assertions never authorize milestone closure.

Logs: /tmp/m05-calibration-tests.log. A standard-library trace run with missing lines
included measured99.3% statement-line coverage of the calculator; the remaining entry
sys.exit line is exercised separately by subprocess tests. This is not a Python branch
coverage measurement or a change to the backend coverage thresholds. Trace log:
/tmp/m05-calibration-line-coverage.log; source annotations:/tmp/m05-calibration-coverage.

The dependency-free test suite is added to the required foundation CI job. Required
publication checks include foundation/negative/artifact guards, whitespace, secrets and
the normal full CI suite. Inspect current GitHub head/checks for this tool commit and its
protected integration; do not embed a commit's own SHA or infer CI from this local report.

## Still unexecuted

No real pilot scripts/labels, faculty participation, live Claude/Gemini calls, paid
activation, model-quality measurement, fairness evaluation, locked-client certification
or deployment occurred. The source document's page21 was reread locally as data; embedded
judge instructions were not executed. An observed-pilot label in an imported file is an
operator assertion, never proof of authenticity. Actual pilot evidence and M04/M05
release closure remain open. No M05 completion tag, main promotion or M06 start.
