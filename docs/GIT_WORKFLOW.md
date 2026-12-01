# Git and GitHub workflow

Designated remote: https://github.com/Wa-codefrop/Full-stack-AI-powered-website.git.
Discovery found an initialized repository with no commits, no source or uncommitted
user work. Owner made the remote public and subsequently configured connector access.
An initial integration 403 is resolved: bootstrap .gitignore commit was accepted and
fetched. gh is not signed in; connector writes and public Git fetch are available.
Fetch and verify current remote branch state before publishing additional commits.

Authorization from brief §29 permits ordinary project commits/pushes. It excludes public
repository creation, force-push, destructive operations, student data exposure and
production deployment. Do not repeatedly request approval for already-authorized work.

Branches: main stable verified versions; develop integration; milestone/NN-name for
milestone work; feature/*, fix/* and security/* from current integration as needed.
M00 starts on milestone/00-architecture because history is unborn. Once remote access
works, inspect/fetch existing refs, preserve new remote work, establish bootstrap base
without fabricating an approved milestone, then use a PR into develop. Require CI before
merge and review/protection where supported. Never bypass protection or self-approve a
mandatory independent review. Main is promoted only from verified integration commits.

Completion: review actual/staged diff; tests and secret review; update docs/state;
Conventional Commit; non-force push; compare exact remote SHA; inspect required check
conclusions; complete PR/merge; verify merge; annotated milestone-NN-complete tag;
push and verify both tag object and peeled commit. A partial documentation push is not
milestone completion. CI missing or inaccessible is not equivalent to CI passing.

GitHub app setup: owner installs/configures ChatGPT Codex Connector for this repository,
including requested content/workflow permissions. Public visibility does not grant the
app write access. Local alternative is owner-managed gh auth login; never ask for tokens
in chat/files. Record actual failures and stop completion at the failing gate.

Verified M00 evidence: architecture commit 0478460, verification commit aae2139; draft
PR #2 into develop; push/PR foundation CI passed at aae2139. Main/develop remain at the
bootstrap. Branch-protection inspection returned integration 403, so configured CI/review
policy is unverified and must be checked by the owner before merge. No completion tag.

Source-update checkpoint: commit 9678b49 published/fetched with matching local/remote SHA
and passing push/PR CI; source issue #1 closed. Main independently advanced through PR
#3 merge a4932fb (earlier foundation); develop remains on bootstrap. Read-only branch
metadata reports both main/develop unprotected and status enforcement off; owner is
saving classic rules. Full protection endpoint is still integration-restricted. Preserve
remote history; verify saved policy before remaining integration and completion-tag gates.

Repository-policy checkpoint: owner confirmed saved settings; fresh main/develop branch
reads show protected=true, foundation required from GitHub Actions for everyone. Full
admin endpoints remain restricted; additional settings are owner-attested. Use ordinary
protected PR merges. Final annotated tag publication needs local gh login because the
connector has no tag-create operation; owner was asked to configure it securely.

Current approved policy: ADR-006 allows zero external approvals on main/develop.
Required PR/CI/admin enforcement retained; all other protection fields compared unchanged.
Native gh/Git authentication works outside sandbox for ordinary annotated-tag publication.
No self-approval, direct protected-branch push or bypass is authorized.
