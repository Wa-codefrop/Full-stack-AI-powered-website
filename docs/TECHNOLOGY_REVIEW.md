# Technology compatibility and licensing register

Reviewed official documentation on 2026-12-02. M00 installs no packages. Existing Node
24.21.0 meets Vite's documented Node requirement; Node 24 is a supported LTS line, while
26 is also LTS. Choose the latest supported patched LTS compatible with all M01 packages;
do not equate this installed patch with the latest release.

| Components | Proposed purpose / license baseline | Installation gate |
|---|---|---|
| React, TypeScript, Vite | UI/types/build; MIT/Apache-2.0/MIT | Verify latest stable engines and React plugin peers; production build |
| Tailwind, shadcn/ui | Design system; MIT | Follow current Vite integration; review generated components and accessibility |
| React Router, TanStack Query | Routes/server state; MIT | Current APIs/React peers, account-switch cache tests |
| Recharts, Monaco, React Flow | Charts/editor/graph; MIT baselines | Lazy load only in relevant milestone; graph list alternative; verify transitive licenses |
| Express, Zod | API and validation; MIT | Current stable supported Node engines, error semantics, strict DTO tests |
| Firebase web/Admin/CLI | Auth/database/emulators | Review official SDK licenses/engines/Java requirement; never ship Admin in SPA |
| Gemini SDK | Server adapter | Verify supported SDK/API and model at M04; capability/schema and provider-terms evaluation |
| Vitest, RTL, Supertest, Playwright | Automated quality gates | Peer compatibility, CI browser/emulator runtime and reproducible lockfile |
| PWA plugin | Public-shell-only service worker | Cache isolation/privacy tests; avoid private offline caches by default |

No exact package pins or successful compatibility matrix are claimed before installation.
For each selected package record package/version, official source URL, engines/peers,
license, direct/transitive vulnerability review, decision and executed build/tests in M01.
Commit one npm lockfile. Add chart/editor/graph/worker dependencies when their milestone
needs them, not speculatively. Tools/licenses for native conversion are reviewed separately.

Gemini candidates currently documented: gemini-3.8-flash for mentor quality evaluation,
gemini-3.5-flash-lite for cheaper constrained tasks. These are evaluation candidates, not
fixed production defaults. Require explicit GEMINI_MODEL configuration and verify
availability, deprecation, regional/data terms, schema support and education evaluation
before use. No provider key exists in this repository.

Sources: [Node release policy](https://nodejs.org/en/about/previous-releases),
[Vite setup](https://vite.dev/guide/), [React](https://react.dev/learn),
[Express](https://expressjs.com/en/starter/installing.html),
[Firebase Admin](https://firebase.google.com/docs/admin/setup),
[Gemini Flash](https://aistudio.google.com/docs/models/gemini-3.8-flash),
[Gemini Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite).
