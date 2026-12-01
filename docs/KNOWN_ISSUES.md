# Known issues and technical debt

| ID | State | Issue | Resolution / gate |
|---|---|---|---|
| KI-001 | Resolved for connector writes | Initial integration 403 resolved after owner granted access; bootstrap write and public Git fetch succeeded | Full foundation branch and CI still require verification; local gh remains unauthenticated / M00 |
| KI-002 | Open | Separate official syllabus attachment absent; HEC PDF located but web fetch timed out and direct download DNS failed | Retrieve authoritative PDF/notification, hash/compare every topic/weight/rule / M00 |
| KI-003 | Open | Official 2027 duration, passing score and negative marking unverified | Keep null, distinguish practice settings; require cited update / M02 |
| KI-004 | Pending | Exact npm/native tool version/peer/license/security compatibility not yet reviewed | Resolve from official docs/registry immediately before installation / M01,M04,M08 |
| KI-005 | Pending | No runtime application, cloud environment, rules or integration tests yet | Sequential milestones with applicable gates; do not claim production readiness |
| KI-006 | Pending | Cloud region, privacy/terms/minor-user policy and approved budget unspecified | Owner policy decision before provisioning/real student data / M11 |
| KI-007 | Pending | Secure converter egress and PDF-to-DOCX feasibility unproven | Isolation and accuracy/license spike; no unsupported capability advertised / M08 |

No existing functionality was removed. No dependencies were added. Open design decisions
are tracked rather than concealed as implementation. Deferred secondary requirements
remain assigned in the matrix; there is no implicit scope deletion.
