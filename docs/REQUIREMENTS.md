# Requirements and scope control

The full source request is retained verbatim in source/MASTER_DEVELOPMENT_PROMPT.txt.
`contracts/requirements.json` is the machine-readable register; the traceability matrix
is its reviewable table. FR identifies product capabilities, NFR identifies cross-cutting
constraints, and SR identifies every source section/numbered subsection, including all
clauses within it. SR parents include narrative instructions, lists and nested headings;
they are not satisfied by implementing only their heading. No omitted clause is waived.

MVP is M01–M05; M06–M12 remain authorized scope with their full requirements. Optional
features retain the original conditions (e.g. secure live code execution and technically
feasible later media conversions). Major architecture/scope changes require owner approval.

Every row has a delivery milestone, design reference and required proof. Implementation
and test-evidence fields are null until real code/tests exist. Planned architecture is
not a working feature. At delivery, split source groups further whenever independent
clauses need different status, map actual files/tests and verify all clauses before
marking a group complete. Source line anchors allow exact review against the brief.

Examination unknowns stay null. AI assistance must not masquerade as official content,
objective grades remain deterministic, and official syllabus coverage is preserved.
Educational core precedes commercial/file tooling. No payment processing or prices are
invented. Completion requires tests, documentation, remote SHA, applicable CI and tag.

## Owner-approved source updates

ADR-007 replaces the fixed Gemini-only integration direction with configurable providers.
ADR-008 applies the supplied NSCT 2027 framework to the current exam pattern, superseding
the brief's fixed-100 default for this profile. Preserve the original brief and earlier
149-topic sources unchanged; their historical facts are not the active NSCT default.
See NSCT_2027_TEST_PATTERN.md. M02 curriculum/roadmap and M05 assessment acceptance
must use versioned pattern data, including programme domain, cognitive/GA tags, separate
prompt writing and explicit unknown global passing/combined scoring rules. No unrelated
product requirement is waived, and the read-only pattern page is not an exam engine.
