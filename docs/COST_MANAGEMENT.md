# Cost estimates and safeguards — 2026-12-02

These are USD planning scenarios, not a quote or authorization to spend. No resources
or paid API calls were activated. Region, billing account, taxes, currency, traffic and
provider terms can change the bill. Recheck prices before M04 and before deployment.

Official [Gemini pricing](https://aistudio.google.com/docs/pricing) currently lists
Flash-Lite 3.5 at $0.30 input / $2.50 output per million tokens; Flash 3.8 at
$0.75 / $3.75 through December 31, 2026 and $1.50 / $7.50 from January 1, 2027.
Output includes thinking tokens. The free tier's data-use terms differ from paid use;
do not send private student content under unreviewed free-tier terms.

Model choice is evaluated at M04, not hardcoded. `contracts/cost-model.json` is a
reproducible arithmetic model: 8 AI requests per active student on 22 days/month,
4,000 input tokens and 1,000 billed output tokens/request, no cache credit assumed.

| Scenario | Requests/month | Input/output million tokens | Flash-Lite | Flash 3.8 December | Flash 3.8 January onward |
|---|---:|---:|---:|---:|---:|
| 100 active students | 17,600 | 70.4 / 17.6 | $65.12 | $118.80 | $237.60 |
| 1,000 active students | 176,000 | 704 / 176 | $651.20 | $1,188.00 | $2,376.00 |

These numbers exclude multimodal, transcription, OCR, embeddings, provider cache
storage, grounding tools and retries. Reasoning verbosity changes billed output.
Quota reservation must cover worst-case tokens; a typical average is not a maximum.

[Cloud Run pricing](https://cloud.google.com/run/pricing) request-based us-central1
reference rates are $0.000024/vCPU-second, $0.0000025/GiB-second and $0.40/million
requests. At 30,000 requests, 2 allocated seconds/request, 1 vCPU and 0.5 GiB,
gross compute/request cost is $1.527/month before any eligible free allowance.
At 300,000 requests it is $15.27. This intentionally includes no concurrency savings;
AI latency, cold start, CPU settings and billing-account free-tier sharing affect reality.
Long-running file jobs use a different cost/usage model and are excluded from MVP.

[Firebase pricing](https://firebase.google.com/pricing) lists Hosting transfer beyond
360 MB/day at $0.15/GB. Budget from actual daily distribution, not a monthly pool:
with evenly distributed 30 GB/month over 30 days, charged transfer is 19.2 GB ($2.88).
Storage allowances vary by bucket type/region. New Storage usage needs an approved
billing-enabled plan; emulator development avoids cloud billing.

Firestore should be estimated as documents + index reads + writes/deletes + stored
indexes + egress, not just logical API requests. Reference [Firestore pricing](https://cloud.google.com/firestore/pricing)
and [Storage pricing](https://cloud.google.com/storage/pricing) after the owner chooses
the deployment region. Pilot assumption: 20,000 reads/5,000 writes per day and 1 GiB
database; growth: 200,000 reads/50,000 writes/day and 5 GiB. Student files: pilot 50 GiB,
growth 500 GiB. Downloads can dominate costs; cap both storage and download/processing
usage. Do not count free-tier allowances separately for every service/project copy.

Planning reserve for infrastructure excluding AI: pilot $10–$30/month; growth
$50–$150/month, including estimated operational overhead/egress. These reserves are
explicitly unverified budget allowances, not a calculated regional bill. With Flash-Lite,
illustrative MVP total is $75–$95 pilot / $701–$801 growth; with Flash 3.8 January pricing,
$248–$268 / $2,426–$2,526. Exact costing is an M11 gate after region and measured usage.
Backups/PITR/TTL deletes, logging, build/artifact storage, secrets, queue operations,
email/SMS, malware scanning and worker services need separate line items before activation.
No SMS or payment provider is part of the MVP.

Controls: per-user and global atomic token/byte/job reservations, model allowlist,
bounded context/output/retry windows, cache scoped to owner, daily/monthly counters,
admission rejection on exhausted budgets, kill switches and conservative max instances.
Proposed initial AI cap 10 requests/day and 100k reserved tokens/day/student, adjusted
only after cost/quality measurements. All caps are configuration, not public pricing.
Budget alerts are notifications; application admission controls enforce limits.

Free/premium/pro/institutional entitlements are future configurable policy IDs only.
No price, real payment integration, BigQuery service or commercial native-converter
license has been purchased or activated.

ADR-007 adds owner-selected model credentials. Existing Gemini cost scenarios remain
illustrative calculations; they are not prices or quotas for other providers/models.
Saving a connection makes no provider request. Testing is explicit, capped at 512 output
tokens/request and 20 requests/day per account; users must review their provider's terms,
usage and charges. No external paid call or account activation was performed during QA.

## M04 implemented admission, pending live evaluation

The mentor has atomic per-owner and global UTC-day request/token admission, a kill switch,
conservative 10240-token reservations, usage reconciliation and no automatic retries.
Private completed-request reuse expires after 24 hours; saved lessons remain available
in outages. Missing, invalid or over-budget provider usage retains the reservation.
These application counters are not provider invoices; model-specific hidden reasoning,
free-tier data-use terms, exact charges and selected-model quality remain required live
evaluation. MENTOR_ENGINE and PROVIDER_EVALUATION document the actual limits and gates.
No account purchase, paid resource activation, external paid call or deployment occurred.


M05 local assessment limits: selected-owner credentials only, explicit consent, ten evaluation/
draft jobs per owner/UTC day and100 globally; three attempts per job; ten provider calls/job;
45-second timeout and6000 requested output tokens/call. Each call conservatively reserves
UTF-8 prompt bytes plus6000 against200000 owner /2000000 global daily token budgets before
egress. Failures retain reservations; writing blocks all outbound AI. These are implemented
limits, not measured pricing, vendor token reconciliation, billing ceilings or approval to
activate paid resources. Actual model compatibility/usage/cost remains deferred by ADR-010.
