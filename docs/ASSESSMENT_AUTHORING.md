# Assessment authoring and review

Use the local workspace's Assessments page for student papers. Publishing/review tools
are under /assessments/admin. All writes still require server-verified capabilities; merely
opening that page grants no permission. Broader staff administration is M10.

1. Read the exact curriculum version/course/topic in the Curriculum library. Keep source
   membership and the active NSCT profile separate from the historical149-topic profile.
2. A verified assessment:publish author first publishes a versioned practical/short-answer/
   programming/interview rubric, then reviewed questions referencing it where applicable,
   then a bank manifest of exact question/version references. Objective keys/explanations
   are write-only author inputs; publication reads return metadata. All ten formats exist.
3. A verified curriculum:publish administrator approves a checkpoint definition against
   that bank/source/topic, required objective/practical references, percentage gates,
   individual rubric minima and duration. Default objective/practical minimum is80.
   Interview, programming and practical work can supply the rubric component.
4. Students create the matching own memory map, start the approved checkpoint, save/submit
   responses, then request consented selected-provider evaluation or a separate authorized
   human review. The first result cannot bypass required revision/approved memory policy.
5. A failed result exposes explanations/rubric feedback and corrective mentor practice.
   Students may propose30 corrective roadmap minutes for the matching source/topic, then
   review and approve its normal saved proposal. Completed study and history are retained.

The publishing page accepts reviewed JSON to keep versioned bulk authoring concrete. Exact
request schemas are available at GET /api/v1/openapi.json, including question/rubric/bank/
checkpoint publication. Set reviewed:true only after actual review. Do not paste student
work, credentials or source documents into a public issue or repository. No complete bank
is silently fabricated. A source-short bank fails issuance rather than weakening quotas.

Question-draft generation additionally requires verified assessment:publish, a selected
saved connection, exact course/topic/count and aiConsent:true. Proposals are validated but
remain unreviewed. Review/edit their keys, explanations, source fit and ambiguity before
using the ordinary publication action; generation never publishes itself.

For NSCT Part B, publish a reviewed task with rubric nsct-2027/framework-v1, scenario,
instructions, honest practice/source-sample provenance and all29 indicatorDescriptors.
Use C1.a–e, C2.a–f, C3.a–g, C4.a–f and C5.a–e with scenario-appropriate reviewed wording.
The source's generic crediting/count/required-indicator/technical-error rules remain fixed.
A student may write standalone practice or continue one submitted NSCT Part A within its
original150-minute mock cap. Evaluation stays unavailable until writing ends.

Human review requires verified assessment:grade and a distinct assessor account. The
moderation queue lists flagged/borderline/private-sampled scripts. Load a specified owner
and submitted attempt through the audited material action, inspect exact work/rubrics/
original observations, then submit human indicator or rubric ratings and a bounded note.
The server recomputes marks; it never accepts a numerical final score. Checkpoint human
ratings require exact response digests and question/rubric versions. Prompt moderation
follows two independent recorded evaluations, and preserves their original observations.
Never represent synthetic fixtures as real human calibration.

Students report an issued question from review. A verified assessment:publish author can
record a revisioned disposition in the review queue. Publish a corrected future version
when needed; reports/reviews do not rewrite existing paper scores or answer history.

Operational bounds, roles, persistence and unexecuted live/human-calibration/locked-client
proof are documented in ASSESSMENT_EVALUATION and NSCT_PROMPT_EXAMS. Programming remains
text-only and is never executed on the API host. No public deployment is authorized.
