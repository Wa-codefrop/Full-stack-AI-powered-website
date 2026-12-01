# ADR-006 — Owner-approved solo-maintainer review policy

Date: 2026-12-02. Status: Approved by the repository owner.

## Context and alternatives

PRs and automation use the owner's account, which cannot independently approve its own
PR. Alternatives were a separate write-access reviewer or an explicit solo-maintainer
policy retaining protected PRs and required CI.

## Decision and authorization

The owner explicitly approved changing required approving reviews from one to zero on
main and develop. Applied the narrow review-protection PATCH endpoint. Complete
before/after JSON comparisons passed after adjusting only the authorized count.
Required PRs, foundation check/provider, administrator enforcement, force-push/deletion
blocks and existing strictness settings remain unchanged. This is a policy revision;
no independent approval was fabricated and no saved rule was bypassed.

## Consequences

Advantage: an operable single-maintainer workflow with owner accountability.
Disadvantage: no mandatory independent human approval; automated checks and agent
review do not provide that assurance. Add independent review when collaborators exist.

Security: use normal protected PR merges; never disable CI or administrator enforcement.
No deployment or paid activation is authorized. Recheck exact head and CI before merge.
Cost: no cloud/AI resources activated. Migration: raising the approval requirement later
requires an explicit owner-authorized policy update. Do not request this approval again.
