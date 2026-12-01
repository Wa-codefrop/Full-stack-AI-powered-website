# M00 repository policy verification — 2026-12-02

Owner reported saving the requested rules. Fresh GitHub branch API reads independently
confirm the following on both main and develop:

| Field | main | develop |
|---|---|---|
| protected | true | true |
| protection.enabled | true | true |
| required_status_checks.enforcement_level | everyone | everyone |
| required status context | foundation | foundation |
| expected check provider | GitHub Actions, app ID 15368 | GitHub Actions, app ID 15368 |

Branch SHAs at verification: main a4932fbb0b7c2a954b7814ec9b966778a50b7c35;
develop 59b98d0ce89c38a650e475ff00b6bb5fa1c9a162. The owner confirmed the saved PR,
conversation-resolution, up-to-date and force-push/deletion settings from the documented
instructions. These details are owner-attested; full administration endpoints remain
integration-restricted. Do not describe them as independently inspected via that endpoint.
Merge operations must use the ordinary GitHub PR API so server-side requirements are
applied; no administrator bypass or direct protected-branch ref mutation is permitted.

Prior milestone head 790a56fb67d6408ccf970fceefa1528bf251a8c9 has successful push and
PR foundation runs 46739106631 and 46739119140. New closure changes need their own CI.

KI-008 and M00-REPO-POLICY are resolved by owner confirmation plus independent protected
and required-check metadata. Remaining completion stages are final CI, integration/merge,
annotated tag publication and exact remote verification. Local gh is not authenticated;
the connected API has no annotated-tag creation capability, so owner-managed CLI login
was requested. This is a tag transport blocker, not a request to bypass branch rules.

Protected merge verification: PR #2 marked ready after normal incorporation of existing
main history (merge-tree yielded unchanged reviewed tree ced839b6fee30a0b267b0040094ed19415d5f6ea).
Head 7b708be2f2345eb82212fb99b9c181026270c0a5 had successful push/PR runs
46741123215/46741135120. Standard merge API with expected head SHA returned 405:
“At least 1 approving review is required by reviewers with write access.” This directly
verifies an approval requirement as well as enforcement; no merge or bypass occurred.
Owner was asked to arrange a collaborator review. Local gh remains unauthenticated.

Owner-authorized revision ADR-006: narrow PATCH changed required approvals 1→0 on both
branches. Full before/after protection JSON comparisons passed with every other field
unchanged. Required PRs, foundation provider/check, administrator enforcement, force/
deletion blocks and original strictness retained. Authenticated CLI verified outside
sandbox; KI-009/KI-010 resolved. Final protected CI/merge/tag proof remains required.
