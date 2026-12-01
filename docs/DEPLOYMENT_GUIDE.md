# Deployment and recovery plan — not an executable deployment

No environment is deployed or staging-verified. M11 will add reviewed Firebase Hosting
and Cloud Run configurations plus explicit environment approvals. Ordinary CI checks
never deploy. Public deployment and paid activation require separate owner authorization.

Proposed release: verify milestone/release gates → build immutable SPA/container artifacts
→ scan and record SBOM/digests → deploy to authorized staging with environment-specific
identity → smoke test Auth/API/rules/storage/provider limits → observe logs/metrics →
request approval of the concrete production release → deploy approved digest → smoke
test → monitor. Do not provision resources in M00.

Use WIF instead of stored service account keys; scope each deployer to one environment.
Cloud Run starts min instances 0 with conservative max instances and per-service
timeouts/quotas. Pin container digests. Hosting has SPA fallback plus /api/v1 routing;
serve private results with no-store. Store backend Gemini keys in Secret Manager.
Confirm region, billing, retention, support contact and student privacy policy first.

Monitor API error/latency, auth failures, AI provider errors/tokens, quota rejection,
Firestore reads/writes, job queue age/failure/cleanup, object/egress growth and budget.
Alerts have owners/runbooks; alerts alone do not stop spending. Test kill switches.

Recovery proposals: source in verified GitHub commits/tags plus an independent mirror;
daily Firestore backup with 30-day rolling retention; object versioning/soft delete
under a reviewed cost policy; infrastructure/config in Git without secrets; secret
identities and approved recovery procedures separately protected. RPO <=24 h, RTO <=8 h
are initial targets, not proven guarantees. GitHub does not back up student data.

Restore into a separate authorized non-production project, verify record counts and
two-user isolation, reapply deletion ledger/tombstones and validate files/jobs before
serving. Record a restore drill at M10/M11. Rollback Hosting version and Cloud Run
revision to known digests; use additive/backward-compatible schema migrations. Never
roll back deletion or permission tightening by restoring stale backups blindly.
