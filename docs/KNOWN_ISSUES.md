# Known issues and technical debt

| ID | State | Issue | Resolution / gate |
|---|---|---|---|
| KI-001 | Resolved | Initial integration 403 resolved after owner granted access; foundation commits published/fetched and push/PR CI passed | Local gh works outside the network sandbox; connector writes also work / M00 |
| KI-002 | Resolved for supplied-source review | User supplied five-page scanned notification/Annexure-A; hash/archive and visual comparison complete, 149/149 topics and all weights matched | Source labels/page refs preserved; independent issuance authentication not claimed / M00 |
| KI-003 | Open, not a missing-source blocker | Supplied notification does not state duration, passing score or negative marking | Keep null, distinguish practice settings; update only with supported source / M02 |
| KI-004 | Pending | Exact npm/native tool version/peer/license/security compatibility not yet reviewed | Resolve from official docs/registry immediately before installation / M01,M04,M08 |
| KI-005 | Pending | Local M01 runtime/rules/tests implemented; real cloud environment and later modules pending | Sequential milestones with applicable gates; do not claim production readiness |
| KI-006 | Pending | Cloud region, privacy/terms/minor-user policy and approved budget unspecified | Owner policy decision before provisioning/real student data / M11 |
| KI-007 | Pending | Secure converter egress and PDF-to-DOCX feasibility unproven | Isolation and accuracy/license spike; no unsupported capability advertised / M08 |

No existing functionality was removed. M01 dependencies are pinned after metadata/license/compatibility review. Open design decisions
are tracked rather than concealed as implementation. Deferred secondary requirements
remain assigned in the matrix; there is no implicit scope deletion.

KI-008 — Resolved: owner confirmed saved rules and fresh branch metadata independently
reports main/develop protected with foundation CI enforced for everyone. Full admin
settings remain integration-restricted; detailed evidence is in M00_REPOSITORY_POLICY.

KI-009 — Resolved: authenticated gh works outside the restricted network sandbox.
Native Git/CLI can publish annotated milestone tags without credential exposure.

KI-010 — Resolved by explicit owner-approved policy revision ADR-006. Required external
approvals changed 1→0 on main/develop; every other protection field verified unchanged.
Required PR/CI/admin enforcement remains. No independent approval or bypass is claimed.

KI-011 — Open: 14 moderate npm audit findings remain in development-only Firebase CLI
transitives (OpenTelemetry/pubsub, glob/minimatch, uuid chains). No high/critical after
reviewed overrides. CI rejects high/critical; reassess before tooling upgrades and M10.

KI-012 — Open compatibility limitation: tar 8 security override changes stream APIs.
CLI emulator/file-based tar paths tested; node-gyp header stream extraction/native re2
build and cloud packaging are unverified/incompatible. Lifecycle scripts disabled.
Review upstream tool upgrades or a compatible adapter before native builds/deployment.

KI-013 — Unverified cloud integration: real Google OAuth consent/domains, provider settings,
email delivery/custom templates, IAM and staging/production behavior have not been exercised.
Local Google provider emulation is not a real-provider verification. No cloud project or deploy.
