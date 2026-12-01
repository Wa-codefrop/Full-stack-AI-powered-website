# Environment setup

Observed discovery tools: Node v24.21.0, Python 3.14.4, Git and gh. GitHub CLI is not
authenticated. The connector identifies Wa-codefrop. Its initial write failed with
integration 403, then succeeded after the owner configured repository access. Public
Git fetch verified the bootstrap commit. No token was requested, printed or saved.

Current M00 needs Python >=3.11 only: run `python3 scripts/verify_foundation.py` from
the repository root. Copying .env.example is unnecessary until application scaffolding.
No npm install, frontend server, API server or emulator configuration exists yet.

M01 setup: recheck supported LTS Node, package engines/peers/licenses; choose and pin
versions in an npm lockfile; scaffold apps/web, apps/api and packages/contracts. Default
to demo-competencyprep with Auth 9099, Firestore 8080 and Storage 9199 bound to localhost.
Verify Firebase CLI/Java emulator requirements against official docs then document actual
tested start/build/test commands. Do not present prospective commands as runnable now.

Separate development/staging/production project identifiers and secrets. Reject emulator
host configuration in staging/production; reject real cloud credentials/project IDs in
ordinary CI. A developer should be able to learn/test using synthetic emulator data
without a billing account or Gemini key. Paid AI/storage/cloud activation requires owner
authorization. Production secrets use managed identity/Secret Manager, never VITE_.
