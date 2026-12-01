# Development memory map

Legend: DOC = implemented planning artifact only; PENDING = no runtime implementation;
BLOCKED = mandatory external proof unavailable. No application node is completed.

```mermaid
flowchart TB
  Brief[DOC: preserved brief + 207 requirement mappings] --> M0[COMPLETE M00: architecture and contracts]
  M0 --> FE[IN PROGRESS M01: React UI / Auth / route guard]
  FE --> Auth[PENDING: Firebase identity verification]
  Auth --> Policy[PENDING: API ownership + capabilities]
  Policy --> Data[PENDING: users / curricula / evidence in Firestore]
  Policy --> Roadmap[PENDING M02: deterministic roadmaps]
  Roadmap --> Graph[PENDING M03: evidence graph + accessible list]
  Data --> Context[PENDING M04: private context + consent + quota]
  Context --> Gemini[PENDING: Gemini adapter / schema / private cache]
  Graph --> Grade[PENDING M05: checkpoint / mock / mastery]
  Grade --> Revision[PENDING M06: revision / placement / personal analytics]
  Policy --> Files[PENDING M07: private quarantine / Storage / metadata]
  Files --> Worker[PENDING M08: queue / supervisor / restricted converter]
  Policy --> Events[PENDING M09: consented traffic / daily aggregates]
  Events --> Leads[PENDING: scoped lead management + consent]
  M0 --> Cloud[PENDING M11: Hosting / Cloud Run / Secrets / monitoring]
  M0 --> Source[DOC: supplied scan read and 149 topics compared]
  M0 --> RepoPolicy[DOC: protected branches and required CI verified]
  M0 --> Remote[DOC: foundation published; CI passed; M00 tag and protected merges verified]
  Worker --> Risk[OPEN RISK: egress, native licenses and quality]
  Data --> Restore[PENDING: retention / backup / restoration proof]
```

Implemented files: source and provisional curriculum; requirements registry/matrix;
architecture/database/API/threat/cost contracts; agent entry point and continuation
memory; local checker and CI definition. Code dependencies, cloud resources and all
student features are pending. GitHub bootstrap .gitignore write was verified by fetch;
foundation source-review commit 9678b49 has passing push/PR CI. Supplied-source and repository policy are resolved; merge/tag gates remain
open; no merge or completion tag. Check latest evidence-update SHA against Git metadata.

M00 completion is verified in .project/verified-milestones.json. M01 dependency review
is in progress; all runtime modules remain unimplemented pending their evidence.
