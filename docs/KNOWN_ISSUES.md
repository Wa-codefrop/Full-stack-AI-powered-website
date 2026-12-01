# Known issues and technical debt

| ID | State | Issue | Resolution / gate |
|---|---|---|---|
| KI-001 | Resolved | Initial integration 403 resolved after owner granted access; foundation commits published/fetched and push/PR CI passed | Local gh remains unauthenticated; connector writes work / M00 |
| KI-002 | Resolved for supplied-source review | User supplied five-page scanned notification/Annexure-A; hash/archive and visual comparison complete, 149/149 topics and all weights matched | Source labels/page refs preserved; independent issuance authentication not claimed / M00 |
| KI-003 | Open, not a missing-source blocker | Supplied notification does not state duration, passing score or negative marking | Keep null, distinguish practice settings; update only with supported source / M02 |
| KI-004 | Pending | Exact npm/native tool version/peer/license/security compatibility not yet reviewed | Resolve from official docs/registry immediately before installation / M01,M04,M08 |
| KI-005 | Pending | No runtime application, cloud environment, rules or integration tests yet | Sequential milestones with applicable gates; do not claim production readiness |
| KI-006 | Pending | Cloud region, privacy/terms/minor-user policy and approved budget unspecified | Owner policy decision before provisioning/real student data / M11 |
| KI-007 | Pending | Secure converter egress and PDF-to-DOCX feasibility unproven | Isolation and accuracy/license spike; no unsupported capability advertised / M08 |

No existing functionality was removed. No dependencies were added. Open design decisions
are tracked rather than concealed as implementation. Deferred secondary requirements
remain assigned in the matrix; there is no implicit scope deletion.

KI-008 — Resolved: owner confirmed saved rules and fresh branch metadata independently
reports main/develop protected with foundation CI enforced for everyone. Full admin
settings remain integration-restricted; detailed evidence is in M00_REPOSITORY_POLICY.

KI-009 — Open tag transport: local gh is not authenticated; connected GitHub tools have
no annotated-tag creation operation. Owner was asked for browser-based local CLI login
and git credential setup. Ordinary commits/PR merges remain available through connector;
completion tag publication/verification is mandatory before M01. No secrets in chat.

KI-010 — Open required review: ordinary protected merge of PR #2 returned GitHub 405:
“At least 1 approving review is required by reviewers with write access.” PR is ready
and CI passed at 7b708be; another write-access collaborator must review/approve the
latest head. It was authored through Wa-codefrop, so the same account is not an
independent approver. Do not change/bypass saved policy or fabricate a review.
