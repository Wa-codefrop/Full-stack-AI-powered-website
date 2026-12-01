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
