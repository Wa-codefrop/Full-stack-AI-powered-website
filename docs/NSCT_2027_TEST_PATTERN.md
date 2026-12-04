# Active NSCT 2027 test pattern

Current authority for the pattern: owner-selected supplied framework (SRC-10), recorded
in [ADR-008](decisions/ADR-008-nsct-2027-framework-pattern.md). Machine data is
[data/exams/nsct-2027-framework-v1.json](../data/exams/nsct-2027-framework-v1.json);
[active profile](../data/exams/active.json) selects it. Source
[manifest](source/nsct-2027-framework.json) records hash, review scope and local archive.
The app's authenticated Test pattern page is /exam-pattern; it is a reference, not a mock attempt.

| Feature | Earlier notification/brief | Active supplied framework | PDF pages |
|---|---|---|---|
| Sitting duration | Unknown | 150 minutes: A 120 + B 30 | 5–7 |
| MCQ count | 100 | Approx. 50–70; exact count not fixed | 6 |
| MCQ scoring | Negative marking unspecified | Equal marks; no negative marking; four options, exactly one best answer | 6 |
| Part A sections | Ten weighted areas | 75% Computing Core + 25% programme Domain Core | 8–9 |
| Core courses | Legacy 20/10/…/5 weights | Ten courses, each 10% of Section I = 7.5% of Part A | 8, 26 |
| Domain courses | No programme-specific paper | Three courses for each of ten BS programmes | 8–9, 37–76 |
| Cognitive targets | Unspecified | Understand 25%, Apply 30%, Analyze 25%, Evaluate 20% | 9 |
| MCQ GA targets | Unspecified | GA2 40%, GA3 25%, GA4 17%, GA5 18%; joint matrix retained | 10 |
| Part B | Not in older pattern | One prompt-writing task, 30 minutes, 100 marks separately | 7, 13–23 |
| Overall pass/combined weighting | Unknown | Still unspecified; Part B bands are not a global pass rule | 7, 19–21 |
| Exact sitting dates | Tentative Jan 23–24 in earlier institutional notice | January main sitting and later improvement sitting; no exact dates confirmed here | 4 |

Section I course order: Programming Fundamentals; Object Oriented Programming; Database
Systems; Data Structures; Information Security; Artificial Intelligence; Computer Networks;
Software Engineering; Operating Systems; Analysis of Algorithms. Three equal Section II
shares sum exactly to 25% via rational 25/3, not 3 × rounded 8.33. The pattern reference
allows browsing every programme without claiming an official registration or university confirmation.

Part B has C1 knowledge/abstraction 20; C2 problem identification/formulation 25; C3 design/
evaluation 25; C4 tools/techniques/limitations 20; C5 prompt craft/verifiability 10. A level
0–4 determines criterion marks. Expected length is 300–600 words, not a hard cap and not
scored for length. Source bands: Distinguished 80–100; Proficient 65–79; Competent 50–64;
Not yet competent 0–49. Attainment requires level >=2 on each associated GA criterion.
The four Part B GA IDs differ from Part A; display their source labels separately.

Future subjective evaluation must use exact student quotes as indicator evidence, reject
unsupported quotes, validate output, recompute arithmetic, run two evaluations (different
models preferred), flag material disagreement/low confidence/blank/off-topic/copied or
examiner-directed text, and route flagged and borderline work to humans. Student/examiner
prompts embedded in the PDF are source material and have not been executed by the agent.
Candidate writing must not call AI; post-submission AI-assisted evaluation is a separate phase.

Preserve both legacy curriculum files and all 149 earlier topics. Active framework course
lists do not establish a completed CLO/topic import or one-to-one legacy-topic crosswalk.
No complete question bank, official exact-count paper, live grader, combined final score,
full exam engine or institutional authenticity verification is implied by the new reference page.

Integer-count limitation for future assembly: equal marks plus exact 7.5% core-course
and exact 25/3% domain-course shares would require a total divisible by 120, outside the
source's approximate 50–70 range. A real practice assembler must define and disclose a
reviewed rounding policy and actual allocations, rather than claim all course percentages
are simultaneously exact. No official rounding tolerance is specified in this framework.

The subsequent [curriculum import](CURRICULUM_AND_PREFERENCES.md) now exposes all
40 course outlines and CLOs with source pages. The source pattern reference remains
separate from the future M05 exam-attempt engine. The M02 roadmap engine now uses
the imported courses for study planning; study reservations are not exam attempts.
