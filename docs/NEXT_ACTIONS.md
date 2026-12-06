# Next actions — complete M05 assessments

Owner ADR-010 defers API keys/live-model proof. Continue with synthetic providers, retain
that verification as unexecuted, and do not block coding on keys/model/spend. Main/tags
stay M03; M04 closure remains deferred. No deployment or partial completion tag.

1. Publish the locally verified practice-attempt checkpoint (446 cases): staged review,
   commit/push and exact required CI; update existing draft PR 16. Prior publishing ee1406b exact push/PR CI
   47541810222/47541815042 passed. Verify the current checkpoint from GitHub metadata.
2. Implement trusted checkpoint/practical rubric grading and M03 evidence/mastery integration
   without promoting practice self-report, then legacy weighted 100-question mocks and full
   Part B writing/AI denial/double-evaluation/quote/moderation safeguards.
3. Build accessible exam/checkpoint/history/review UI, countdown/navigation/flags, diagnostics,
   content reporting and complete security/accessibility/regression acceptance. Timed practice
   backend now works, but no exam workspace or complete authored bank is claimed.

Read M05_IMPLEMENTATION_PLAN, ASSESSMENT_ATTEMPTS, M05_ATTEMPT_CHECKS and the M05 report.
Protect private key snapshots and never return them from active attempts. Expiry uses the
original server deadline and last accepted answers; late save errors still commit expiry.
Preserve development services/private records; QA uses separate ports/ignored logs. Full
vendor/cloud/privacy/restore/performance gates retain their explicit later scope.
