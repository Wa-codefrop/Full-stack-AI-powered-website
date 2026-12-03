# Development memory map

Legend: DOC = implemented planning artifact only; PENDING = no runtime implementation;
BLOCKED = mandatory external proof unavailable. LOCAL = implemented and tested locally; future cloud gates remain.

```mermaid
flowchart TB
  Brief[DOC: preserved brief + 207 requirement mappings] --> M0[COMPLETE M00: architecture and contracts]
  M0 --> FE[COMPLETE M01: React UI / Auth / route guard]
  FE --> Auth[LOCAL M01: Firebase identity verification]
  Auth --> Policy[LOCAL M01: API ownership + capabilities]
  Policy --> Data[LOCAL profiles, curriculum and preferences; PENDING evidence]
  Policy --> Roadmap[IN PROGRESS M02: planning; no roadmap runtime]
  Roadmap --> Graph[PENDING M03: evidence graph + accessible list]
  Data --> Context[PENDING M04: private context + consent + quota]
  Context --> Gemini[LOCAL connections: multi-provider adapters; PENDING mentor/schema/private cache]
  Graph --> Grade[PENDING M05: checkpoint / mock / mastery]
  Grade --> Revision[PENDING M06: revision / placement / personal analytics]
  Policy --> Files[PENDING M07: private quarantine / Storage / metadata]
  Files --> Worker[PENDING M08: queue / supervisor / restricted converter]
  Policy --> Events[PENDING M09: consented traffic / daily aggregates]
  Events --> Leads[PENDING: scoped lead management + consent]
  M0 --> Cloud[PENDING M11: Hosting / Cloud Run / Secrets / monitoring]
  M0 --> Source[DOC: legacy 149 topics preserved; NEW active NSCT framework + pattern reference]
  M0 --> RepoPolicy[DOC: protected branches and required CI verified]
  M0 --> Remote[DOC: foundation published; CI passed; M00 tag and protected merges verified]
  Worker --> Risk[OPEN RISK: egress, native licenses and quality]
  Data --> Restore[PENDING: retention / backup / restoration proof]
```

Implemented files: source/requirements/architecture contracts plus apps/web, apps/api,
packages/contracts and infra/firebase for local M01 authentication. Test evidence is
in test-reports/M01_AUTHENTICATION_CHECKS.md. All later product modules and cloud
resources remain pending. M00 remote completion is verified in .project/verified-milestones.json;
M01 exact-head CI/protected merges/remote tag are verified. M02 AI connection settings
are implemented and locally tested; curriculum/browser/preferences are local; roadmap runtime remains pending.

ADR-008/SRC-10 is now the active NSCT test-pattern authority. /exam-pattern and source
schemas/data are implemented and locally tested; CLO/topic import is local; roadmap engine
and M05 exam/grader remain pending. Legacy 149-topic data is preserved, not the active
fixed-count blueprint. See M02_NSCT_FRAMEWORK_CHECKS for actual scope/evidence.
