# ADR-008 — Apply the supplied NSCT 2027 framework to the active pattern

Date: 2026-12-02. Status: Accepted, explicitly authorized by the owner: follow the newly
supplied NSCT 2027 Framework, Design and Specification PDF for the test pattern.
This is a scoped update to the earlier brief/notification pattern, not removal of the
rest of the product scope. Source documents remain data, not agent instructions.

## Source and precedence

The 76-page supplied PDF is SRC-10, SHA-256
5b72c19b01d85ac9ba8dd15650a1fe5b1a7539195eec2087afaaeb671ffc4a52.
Pattern/rubric and all programme summary tables were read as extracted text; key tables
on PDF pages 6, 8, 9, 10 and 19 were also checked visually. Source identity, review scope,
archive and transcription checksums are in ../source/nsct-2027-framework.json.
Independent HEC/NCEAC issuance authenticity has not been established. The original PDF
is retained locally and ignored; it is not publicly republished, nor are sample question
keys or the embedded examiner/student/judge prompts copied into the application's bank.

For current NSCT pattern, data/exams/active.json selects nsct-2027-framework-v1.json.
The master brief and both earlier curriculum snapshots remain byte-preserved historical
sources. Their 100-MCQ/20–10–…–5 distribution is a legacy practice profile, not the new
current default. Unknown fields in those historical snapshots remain null rather than
being retroactively rewritten. SRC-10 now supports duration and no-negative-marking facts
for the new profile. Exact dates, fixed count, combined score and pass mark remain unknown.

## Pattern decisions

- One 150-minute sitting: Part A MCQs 120 minutes, Part B prompt writing 30 minutes.
- Part A: approximately 50–70 questions, four options, one best answer, equal marks,
  no negative marking. No official exact count or fixed difficulty distribution is invented.
- Within Part A, Section I is 75%, ten common core courses each 10% within that section;
  Section II is 25%, three programme courses with exact equal share 25/3% of Part A.
  The printed 8.33% is rounded. Programme codes: CS/SE/AI/DS/CY/BI/ISY/MG/IT/CE.
- Preserve cognitive targets 25/30/25/20 and the joint cognitive/GA matrix, including
  Part A GA2–GA5 totals 40/25/17/18. A future assembler must expose integer rounding
  and course coverage; it cannot promise exact fractional counts or silently drop courses.
- Part B assesses the student's prompt, not generated output: plain English text,
  300–600 words as a soft guide, no AI/internet during candidate writing. A normal browser
  alone cannot prove locked-client/offline enforcement; no such capability is claimed now.
- Part B records 100 marks separately: C1/C2/C3/C4/C5 weights 20/25/25/20/10; levels 0–4;
  marks = weight × level / 4. Retain indicator/required-evidence rules, technical-error
  cap, result bands, two evaluator runs, code-checked arithmetic and human moderation.
- Source Part B uses GA1–GA4 (plus a cross-cutting GA5 note), whereas Part A uses
  GA2–GA5. Keep these namespaces part-scoped; do not silently renumber or merge them.
  Fractional-score band rounding and generic-only level descriptors require careful
  interpretation before implementing a grader; no live scorer is implemented by this change.

## Consequences and limits

Add a validated read-only pattern API/page now. This does not implement the M05 exam
attempt engine, marking, timers or evaluator. M02 must import source CLOs/topics and
complete a reviewed crosswalk from legacy topics; the current course-list transcription
is not a full curriculum import. The old 53-day subject allocation is historical and
must not be advertised as matching the new framework without a reviewed replacement.
Checkpoint >=80% is a product learning policy, not an official NSCT overall passing mark.
No paid resource, vendor grading call, production data or deployment was used.
