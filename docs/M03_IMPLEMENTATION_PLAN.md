# M03 implementation contract — 2026-12-04

The complete brief section 8 and all subsections remain the acceptance contract.

1. Persist owner/curriculum-version memory independently of study completion: bounded
   personal notes, confidence, mistakes, subtopics/related concepts, learning dependencies
   and study sessions with correction/deletion. Preserve immutable scored evidence/history.
2. Implement versioned configurable mastery policy and trusted backend-only evidence
   ingestion. No public score setter. Separate objective/practical/revision evidence,
   consistency, repeated misconceptions and elapsed-time retention estimates. Missing
   required evidence yields insufficient evidence, never a redistributed perfect score.
   Policy activation requires verified curriculum-editor capability.
3. Build all-source subject/topic graph with typed membership/prerequisite/related/learning
   relationships; validate dependencies/DAGs/version boundaries. Optional personal
   subtopics are labelled. Use reviewed React Flow, lazy loaded, with expandable groups,
   zoom/pan, selection, subject/search/weak/revision filters and accessible list alternative.
4. Expose all node details, evidence, history, study time, last study, confidence, mistakes,
   misconceptions, revision due/history, suggested practice and deterministic next action.
   Scores/states derive server-side. M05 supplies real graded evidence, M04 AI advice,
   M06 adaptive revision; absent records are shown honestly, not fabricated.
5. Export complete private map as JSON and escaped SVG, including source/version/policy
   provenance and estimate labels. Owner-scoped queries/revisions/idempotency, bounded
   records, denied client rules and safe old-account responses remain mandatory.
6. Verify score/state boundaries, source/DAG/version behavior, retention, deletion without
   evidence loss, concurrency/ownership/rules, responsive/a11y graph/list/export and all
   prior regressions. Update full traceability/state/docs/report; protected Git/CI/merges
   and annotated remote completion tag before M04. No deployment or paid provider calls.

The initial policy is an unapproved proposal until an authorized curriculum administrator
publishes an immutable active version. Synthetic fixtures exercise every earned state and
trusted-ingestion boundary; they do not claim a live M05 grader or real assessment history.
