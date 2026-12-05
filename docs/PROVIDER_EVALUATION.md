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
