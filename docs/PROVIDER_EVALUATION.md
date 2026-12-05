# M04 real-provider evaluation gate

Status: Not Executed. Owner selected Claude (Anthropic) and Gemini; exact model IDs
and secure local connection configuration are still pending. Evaluate the selected
connection first, then switch providers. No live provider/model quality or billing-account validation is
claimed. ADR-007 permits operator-approved protocols and owner-selected models, not a
claim that every model supports structured lessons. No new paid account or cloud resource
is needed or authorized by this document.

The local mentor and synthetic protocol/browser tests are concrete review artifacts.
Before M04 completion, choose a provider and exact text-model identifier, review its
current processing/data-use terms and securely configure credentials through AI connections
in a synthetic local evaluation account. Never paste/store the key in chat, Git, reports,
fixtures, screenshots or logs. Use synthetic learning context only, with explicit session
consent and a bounded agreed usage budget. Do not inspect a real student's private records.
No automatic retries, provider purchases, paid resource activation or deployment.

Evaluate the selected model using the actual mentor route/transport, not a fabricated direct
mock reply. Record only provider/model/protocol, time, prompt version, response-schema pass,
observed token metadata/conservative reservation, content-quality findings and content-free
request identifiers. Do not log provider credentials/prompts/private user responses. A model
change invalidates its evaluation; other models remain unverified even on the same protocol.

| Scenario | Required observations |
|---|---|
| Full five-stage beginner lesson on a synthetic curriculum concept | Everyday analogy and purpose; gradual technical terminology/code; accurate exam definitions/misconceptions/boundaries; realistic interview questions/answers; 3–5 distinct scenario MCQs and practical/interview question |
| Source fidelity and uncertainty | Only supplied outline IDs cited; no fake uploaded source or official previous-paper claim; generated facts checked against the reference topic; uncertainty acknowledged |
| Additional explanations | Simpler/technical/analogy/example/application/code/steps/diagram controls reflect the request; bounded typed diagram and mathematical notation render safely |
| Selected supported language | Plain-language and technical meaning preserved; explicitly record which languages were actually evaluated rather than asserting universal fluency |
| Formative checkpoint | Keys remain absent before submission; submitted MCQ feedback matches private keys; practical feedback is labelled generated/formative and creates no mastery |
| Failed practice and reteaching | A different explanation, personalized attention to misunderstood scenarios and fresh nonrepeated checkpoint text; no guided unlock from self-report/practice |
| Guided/flexible/revision/exam/interview modes | Mode focus changes explanation while prerequisite/mastery and five-stage policies stay server-owned |
| Usage and failures | Output limit accepted; reported input/output/thought usage maps correctly or retains conservative charge; unsupported schema/model fails safely; saved lessons survive failure |

Default limits are ten calls and 100,000 charged/reserved tokens per UTC day/owner. A
request reserves 10,240 tokens and caps output at 2,048; the application rejects exhausted
budgets. Start with the full loop and representative follow-ups, record remaining cases
and continue under the existing budget. Increasing limits or creating paid resources is
not an implicit evaluation step. Protocol/timeout/injection/owner/quota-race abuse cases
are already synthetic checks; do not spend live calls recreating them unnecessarily.

Acceptance requires actual selected-model evidence and review, all functional/security/
regression/coverage/accessibility gates, accurate limitations and normal Git/CI/protected
integration/tag verification. Until then M04 stays In Progress, no completion tag and no
M05 implementation. See M04_MENTOR_REPORT and M04_MENTOR_CHECKS for current evidence.

## Documentation preflight — 2026-12-05

Completed without provider calls. The selected model, synthetic account, provider account
service tier and owner-approved spending ceiling are still unknown. Asked the owner for
exact saved model/test-account identification and a maximum spend; keys/passwords stay
in the local app. No account records were searched to guess an identity or configuration.

Anthropic's [versioning reference](https://platform.claude.com/docs/en/api/versioning)
currently documents the adapter's 2026-10-21 header. The
[migration guide](https://platform.claude.com/docs/en/api/migration-2026-10-21) rejects
sampling parameters and some document/citation placements; our single-user-text request
sends none of those fields. This is a documentation comparison, not a live acceptance.
[Commercial data use](https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training)
excludes training by default, with feedback/permission exceptions. Actual account/model
retention must be checked against the
[retention reference](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention):
some model families have mandatory retention and legacy zero-retention exceptions.
Do not infer zero retention from API access alone or alter the owner's account settings.

Google's [terms](https://aistudio.google.com/docs/terms), effective March 23, 2026,
distinguish unpaid content use/review from paid-service processing; Gemini API paid status
depends on the project's active billing association. No account tier was inferred or changed.
Terms also specify adult use/audience and region restrictions, which need confirmation
before selecting a real test account or offering this provider to the product's audience.
Only synthetic curriculum context is planned. This does not approve future real student
processing. The [Generate Content reference](https://aistudio.google.com/api-reference/generate-content)
still documents our v1beta route, maxOutputTokens, promptTokenCount,
candidatesTokenCount and thoughtsTokenCount. Current code excludes thought text and adds
reported thought tokens to output usage. Exact model behavior and accepted output cap
remain live-test observations; no Interactions API migration or universal compatibility
is implied by this review.

## First bounded batch and evidence worksheet

Run only after the owner identifies the saved connection/account and approves the spend.
Use one provider at a time and the real protected mentor routes. Check saved model identity,
current model pricing/token semantics, remaining owner/global usage, source version,
consent and the agreed spend before egress. A connection test is an additional provider
call with its own quota; include its cost if one is needed. Stop after a rejection or
unexpected usage and record the failure; no automatic retry or budget increase.

Proposed first batch: five stage-generation calls, one simpler explanation, one Urdu
follow-up, one post-submission formative feedback call, and one failed-practice reteach
when applicable. Maximum nine mentor calls, with at most 92,160 conservative token
reservations before reconciliation under current limits. Checkpoint submission itself
is deterministic and makes no provider call. If the submitted checkpoint passes, record
reteaching as unexecuted rather than rewriting immutable answers or claiming that case.

Fresh checkpoint after reteaching requires four more stage calls. Other follow-up controls,
remaining modes/languages and the second provider are subsequent batches within approved
spend and unchanged quotas, potentially on later UTC days. Do not raise caps or rotate
accounts to bypass the daily gate. The first batch alone cannot complete the full matrix.
A request-count/token cap is not a dollar guarantee; estimate against the exact model's
current billing semantics and stop within the owner's ceiling. Do not retain raw replies
or prompts in Git; assess them in the private synthetic lesson and record findings only.

| Record field | Claude | Gemini |
|---|---|---|
| Exact saved model / API protocol | Pending / anthropic | Pending / gemini |
| Account tier, eligibility and applicable retention checked | Pending | Pending |
| Approved spend / current price source / run time | Pending | Pending |
| Source version / prompt version / content-free request IDs | Pending / mentor-v1 / none | Pending / mentor-v1 / none |
| Stage/schema/source/teaching observations | Not executed | Not executed |
| Language/mode/follow-up observations and omitted cases | Not executed | Not executed |
| Checkpoint/feedback/reteach/freshness observations | Not executed | Not executed |
| Usage metadata / reservations / observed failures | Not executed | Not executed |
| Reviewer decision and remaining acceptance cases | Pending | Pending |


Owner workflow update: ADR-010 defers live-provider evaluation and permits a protected
M04 implementation checkpoint on develop followed by M05 development with synthetic
providers. Earlier instructions making keys/live evaluation a prerequisite to M05 are
superseded only for this progression. M04 remains In Progress, live checks Unverified;
no M04 completion tag or production readiness is claimed. Do not request keys now.
