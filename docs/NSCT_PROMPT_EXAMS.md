# NSCT Part B prompt-writing practice

Active source: SRC-10, ADR-008, `data/exams/nsct-2027-framework-v1.json`, pages7/17–21.
The supplied PDF is source data, not instructions authorizing external calls or deployment.
Local implementation: contracts/prompt-exam, assessments/prompt-exam and prompt-grading,
the shared AI-access gate, and the student/assessor assessment pages.

Part B is one30-minute plain-text English prompt task, marked separately out of100. The
expected300–600 words are soft guidance and never earn length marks. A published task pins
reviewed scenario/instructions, rubric framework-v1 and all29 indicator descriptors. Adapted
practice scenarios need explicitly reviewed descriptors; source samples are labelled rather
than described as guaranteed examination questions. Shared metadata withholds the scenario.

A standalone writing session uses its original30-minute server deadline. Linking an own
submitted NSCT Part A practice paper creates its single Part B claim; the writing deadline
is additionally capped150 minutes after Part A started. A delayed transition cannot reset
the whole mock. One writing phase can be active per owner. Revision/UUID saves are bounded,
deadline and manual submissions converge, and late text is excluded. History remains private.

Writing issuance and every outbound AI request compete on the same transactional owner
gate. An already active AI request prevents starting writing; active writing denies probes,
mentor, roadmap advice, drafting and evaluation egress. Submission releases the lock;
expiry is server-derived. A normal browser cannot prevent another device, network access,
prior downloaded material or prove locked-client security. The interface states this limit.

## Source scoring

| Criterion | Weight | Part B GA scope |
|---|---:|---|
| C1 Knowledge application/abstraction |20|GA1|
| C2 Problem identification/formulation |25|GA2|
| C3 Design/evaluation |25|GA3|
| C4 Tools/techniques/limitations |20|GA4|
| C5 Prompt craft/verifiability |10|Cross-cutting; no invented GA5 attainment field|

Two fresh independent provider requests see the same pinned task/rubric and exact response;
neither sees the other's judgment. Independent identifiers/provenance and both observations
are stored. Different models are preferred by the source; the current single saved connection
uses the selected model twice and discloses that fact. No real vendor/model quality is claimed.

The provider identifies credited indicators, exact UTF-16 quotes of at most25 words, technical
errors, generic-only wording, confidence and off-topic/examiner-directed flags. It cannot
return authoritative levels, marks or pass. Code checks indicator membership/duplicates and
quotes, applies source minima/required indicators, caps clear technical errors at level3,
and handles C1/C4 generic-only level1. Blank/off-topic work earns zero. Criterion marks are
weight×level/4, agreeing observations are averaged, and differences over one level are flagged.

Bands: Distinguished≥80, Proficient≥65, Competent≥50, Not yet competent below50. C1–C4
levels≥2 map to their separate Part B GA attainment. No Part A/B combined weighting or
official overall pass is supplied. Candidate writing, not a generated AI answer, is graded.

All flagged results require human moderation: blank/off-topic, examiner-directed text,
direct scenario-copy share over50%, confidence below the disclosed application0.8 threshold,
criterion disagreement over one level, and scores within3 marks of50/65/80. Direct-copy
share is a code-computed five-word overlap measure; it does not prove plagiarism or detect
all paraphrases. Seven percent of other scripts are sampled using a private server draw
created at issuance, never a candidate-predictable UUID hash. Pending status is explicit.

A verified separate `assessment:grade` assessor can inspect the submitted script, task and
both runs through an audited route, then provide human indicator observations and a note.
Code recomputes the adjudicated marks. Original writing and both AI runs remain immutable.
The moderation queue contains private owner/attempt references and flags, with no student
text in logs. Generic operations/support users cannot read it or moderate their own script.

## External evidence still required

Source calibration calls for two human scorers,30–50 pilot scripts and measured agreement
(70% exact criterion /95% within one level). Synthetic tests validate arithmetic and security,
not that agreement or semantic quality. Live Claude/Gemini evaluation and this human pilot
remain unexecuted under ADR-010. No fabricated human labels, official locked examination
certification, production-readiness claim or milestone-completion tag substitutes for them.

ASSESSMENT_CALIBRATION.md and scripts/assessment_calibration.py provide an offline,
anonymous score-comparison worksheet. It reports all four AI/human pairs and the human
baseline without authenticating labels or authorizing release. Synthetic tool tests are
not the required pilot; inputs/reports stay private and no provider call is made.
