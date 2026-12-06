# Initial threat model — 2026-12-02

Assets: student identity, private learning records/files/conversations, answer keys,
privileged settings, lead consent, quotas/budget, CI credentials and operational backups.
Actors: anonymous abuser, malicious student, compromised account/admin, injected document,
compromised dependency, AI provider failure and accidental operator error.

| ID | Boundary / threat | Control and required proof | Milestone |
|---|---|---|---|
| TM-01 | Browser spoofs uid/token or role | Verify token/revocation; capability policies; invalid-token/role tests | 1 |
| TM-02 | API reads another student's object (IDOR) | Owner-scoped repositories; two-user matrix for every sensitive route | 1–9 |
| TM-03 | Client changes grade, mastery or answer key | Separate key store; service-only writes; mass-assignment tests | 3,5 |
| TM-04 | XSS via chat, notes, Mermaid or upload preview | Sanitized renderers, CSP, sandbox preview; malicious-output fixtures | 1,4,7 |
| TM-05 | Prompt injection causes private context leak | ACL filtering before retrieval; no model tools; cross-owner/cache tests | 4,7 |
| TM-06 | AI/token or storage exhaustion | Atomic reservations, daily/global caps, bounded retries; concurrency tests | 4,7 |
| TM-07 | Document exploits converter or causes SSRF | Separate disposable sandbox with blocked egress, limits; isolation tests | 7,8 |
| TM-08 | Archive/image bomb or path traversal | Expanded-byte/pixel/page/path limits; malicious synthetic fixtures | 7,8 |
| TM-09 | Retry races duplicate grade, charge or job | Idempotency records, outbox, leases/generation checks; race tests | 2–9 |
| TM-10 | Admin misuse/excess access or exported leads | Capability separation, expiring grants, export audit; negative tests | 1,9 |
| TM-11 | Analytics stores secrets/PII or ignores withdrawal | Allowlist fields, strip query/referrer secrets, consent gate; fixtures | 9 |
| TM-12 | CI dependency compromises cloud | Pinned actions/lockfiles, limited token, WIF, environment approvals | 1,11 |
| TM-13 | Stolen backup or surviving deleted data | Private backups, retention, tombstone reapplication; restore drills | 10,11 |
| TM-14 | Provider outage, corrupt model response | Timeouts, strict schema, safe retries, saved-data fallback; fault tests | 4 |
| TM-15 | Fake timer or parallel submit reveals key | Server deadlines/one-finalization transaction; reconnect/race tests | 5 |
| TM-16 | Logs/export reveal student content or tokens | Structured redaction, no-content audit, scope-limited export tests | 1–11 |

Risk scoring uses likelihood/impact (low/medium/high), not unsupported quantitative
claims. Every control remains unverified until its milestone tests execute. Revisit
this model on new providers, public endpoints, formats, permissions and deployments.


M05 revisits TM-02/03/06/09/14/15/16 with submitted owner snapshots, no student rating/score
setter, independently computed grades, atomic memory receipts and explicit stricter-gate
provenance. Shared writing/outbound transactions close start-versus-egress races. Private
server moderation draws prevent candidate UUID choice bypassing sampling; required human
review is capability-gated, distinct from the owner and audited. Versioned reports cannot
rewrite grades. M05_FINAL_ENGINE_CHECKS maps local proof and explicitly unexecuted live
model/human-calibration/locked-client/cloud/privacy/restore gates.
