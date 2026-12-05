# Next actions — M05 trusted attempts

Owner ADR-010 defers API keys and real-model verification. Continue M05 with synthetic
providers; no key/model/spend request is needed for normal coding. M04 closure remains
unverified; main/completion tags stay M03. No deployment or partial completion tags.

1. Review/publish current persistent-publication checkpoint and verify exact remote CI;
   update existing draft PR 16. Prior core 57c5946 remote SHA / push CI 47524229847 /
   PR CI 47524300271 are verified. Do not infer this checkpoint's publication from prose.
2. Implement owner-bound version-pinned attempts and server timestamps/deadlines, revision/
   UUID/answer/flag handling, explicit/automatic submission races and post-submit key release.
   Question/rubric/bank versions, permissions, immutable audit and source/ref checks exist.
3. Complete checkpoint/mastery/diagnostic evidence, legacy weighted mocks, Part B AI lock,
   quote-evidenced double evaluation/moderation and accessible exam/history/reporting UI.

Read M05_IMPLEMENTATION_PLAN, ASSESSMENT_PUBLICATION, ASSESSMENT_ENGINE and
M05_PUBLICATION_CHECKS. Local 398-case acceptance passes with all critical modules above
90% branches. No full bank, attempt/timer/grader or exam UI is claimed yet. Preserve
existing preview/emulators and private records; QA uses separate ports/ignored logs.
M04 real model checks remain in PROVIDER_EVALUATION for later owner configuration.
