# Mentor engine — M04 implementation under verification

This document describes source behavior, not a completed release or real-provider evaluation.
The full contract is M04_IMPLEMENTATION_PLAN.md; active NSCT pattern remains ADR-008.

## Lesson and assessment boundaries

Sessions belong to the verified token owner and an existing versioned memory-map topic.
All five modes use the same mandatory staged lesson: everyday analogy, technical breakdown,
examination radar, interview angle, then 3–5 scenario MCQs plus one practical/interview
question. Additional controls request simpler/technical explanations, analogy, example,
application, typed visual diagram, code, steps, a supported language, practice, interview/
examination focus or correction. English, Urdu, Arabic, Spanish and French are selectable;
actual fluency and model adherence require the real-provider evaluation gate.

The server chooses the stage. Generated content cannot select database queries, tools,
owners, grades, roles or stage transitions. Stage-five answer indices/explanations live
only in the server record, outside the public lesson DTO. Its free-form title/body/summary/
diagram are replaced with server-owned checkpoint text to avoid accidental key echoes.
Only immutable answer submission releases deterministic MCQ feedback. This is formative
practice: practical responses can receive labelled AI feedback, but no practical grade,
M03 scored receipt or mastery is created. Failed practice can restart the explanation
with a different analogy and fresh checkpoint while retaining prior practice feedback.
Normalized repeated scenario text is rejected; semantic novelty still requires model review.
M05 supplies versioned assessed checkpoints, practical rubrics and trusted earned unlocks.
Flexible learning never changes mastery; guided access requires trusted prerequisite mastery
and all earlier topics in the application’s source-outline learning order. This is an
application mode policy, not an invented official examination restriction.

## Context and consent

Every provider call requires verified email, current operator-approved saved connection,
external session consent and available usage budget. Separate flags cover minimized
preferences, relevant learning memory/assessment summaries, up to 800 characters of current
notes and conversational summary/recent excerpts. No identity/name/email/institution,
unrelated notes, complete history or uploaded file is transmitted automatically. Optional
roadmap selection sends its short objective and at most five matching topic-task statuses;
source/version mismatch is rejected. A lesson objective/message is explicitly user supplied.

Namespaces are curriculum outline/source IDs, learning preferences, long-term learning
memory, assessment summary, student notes, recent conversation and uploaded knowledge.
Files remain empty until M07. Context has at most ten mastered-topic labels, five current
misconceptions/prerequisites, three scored summaries and two recent excerpts. Model-generated
summaries are conversational content, never trusted evidence. All retrieved/input values
are untrusted data with fixed prompt instructions and strict output/citation/diagram
validation; prompt wording alone does not authorize anything.

The current prompt is mentor-v1. Only supplied curriculum-outline IDs may be cited; generated
explanations/questions are not official previous examinations. No uploaded citations are
invented. Outlines do not substantiate every generated technical claim.

## Admission, cache and failure behavior

Per owner default: ten requests and 100,000 conservatively charged tokens per UTC day;
global defaults: 1,000 requests and 10,000,000 tokens. Environment MENTOR_DAILY_REQUESTS,
MENTOR_DAILY_TOKENS, MENTOR_GLOBAL_REQUESTS and MENTOR_GLOBAL_TOKENS are validated operator
configuration. AI_MENTOR_ENABLED is a kill switch; unset enables only local/test generation,
cloud defaults disabled. No deployment, provider account activation or billing is implied.

Each call admits at most 7,936 UTF-8 prompt bytes plus a 256-token protocol allowance,
and 2,048 output tokens; reserve 10,240 tokens atomically before egress. A 45-second
transport deadline, 256-KiB HTTP response and 32,000-character extracted text ceiling
remain. Providers with unsupported output controls fail safely; universal compatibility
is not claimed. Gemini thought-token usage is included when available. Missing/invalid/
over-budget usage retains the full reservation; invoices and provider-specific reasoning
semantics remain an evaluation gate. There are no automatic retries.

An owner transaction permits one active call under a two-minute lease. Global/owner
counters are shared Firestore documents, not process-local enforcement. Quotas fail closed
on corrupt state. Expired/ambiguous calls do not refund themselves. Actual valid bounded
usage reconciles the reservation; a previous-day reconciliation never credits the next day.

UUID request records bind session, canonical input, prompt version, consent epoch and
context/configuration fences. Completed identical retries within 24 hours reuse the private saved response
without egress; conflicting/pending/failed/invalidated reuse is rejected. No response cache
is shared across owners. Content lives in one bounded session document (30 responses,
650,000 serialized bytes), so clearing a conversation cannot leave a private response in
an unrelated cache document. Up to 50 active lessons are available; active filtering occurs
before the bound, so tombstones cannot hide older active lessons.

Before publication, a transaction rechecks session revision, consent epoch, lease, current
connection UUID, memory/topic/graph revisions, consented preference revision, optional
roadmap revision and active mastery policy. Late replies cannot restore cleared context.
Correcting/deleting included personal memory or preferences invalidates derived saved
conversation on retrieval. Disconnecting or disabling a provider does not remove saved
lessons. Provider errors are sanitized and do not log credentials, prompts or responses.

## Presentation and private correction

The mentor workspace has an accessible ordered stage list, explicit next-step controls,
saved responses, consent/usage panels and generated/source/uncertainty labels. Markdown is
a deliberately bounded text-only React renderer: headings, paragraphs, bullet lists, bold,
inline/fenced code and tables. Raw HTML, links, remote images and embeds remain inert text.
Native MathML supports bounded numbers/identifiers, powers/subscripts, fractions, square
roots and common symbols; unknown notation stays literal. Typed diagrams contain at most
ten text nodes and twenty validated edges, with complete node/connection text and a phone-readable single-column layout. No Mermaid,
HTML or student code is executed. This adds no dependency or license/version change.

Explanation reports are bounded private lesson records; the UI does not imply human review.
Consent changes clear responses, summary, checkpoint/practice history, reports and private
cache visibility. Lesson deletion clears content and retains only an ID/hash/revision
creation-time tombstone. Content-free usage/request metadata has a 90-day expiry timestamp;
no deployed TTL/sweeper, provider erasure or full-account deletion is claimed. Parent
Firestore deletion is never used to pretend subcollections were recursively removed.
