# CompetencyPrep AI

A curriculum-based web application by Wajeeh Hasan for study planning and technical exam preparation. The default branch includes authentication, a curriculum library, study roadmaps, and learning memory maps.

## Available on main

| Area | Implementation |
| --- | --- |
| Accounts | Local Firebase authentication, profiles, verified-email gates, and session revocation |
| Curriculum | Versioned course outlines and learning outcomes, including the supplied NSCT 2027 framework |
| Study planning | Manual, deterministic, and optional AI-assisted roadmaps with prerequisites, time budgets, revisions, and exports |
| Learning memory | Interactive maps, optional study notes and confidence, progress views, and private exports |
| AI connections | Owner-selected provider/model settings and encrypted credentials stored through the backend |

The main branch contains the M00–M03 release. Later mentor and assessment work is on development branches. See [current release status](docs/CURRENT_STATUS.md) for the main-branch evidence and [milestones](docs/MILESTONES.md) for the wider scope. Study completion and confidence are recorded separately from assessed mastery.

## Stack

React, TypeScript, and Vite in the browser. Express and Zod in the API. Firebase Auth, Firestore, and Storage run through local emulators during development. Shared request and response contracts are under `packages/contracts`.

## Run locally

Use Node.js 24.12 or later within version 24, npm, and Java 21 or later. A Firebase account, cloud billing, and an AI key are unnecessary for local development.

From the repository root, install dependencies and build the application.

```bash
npm ci --ignore-scripts
npm run build
npm run emulators
```

Leave the emulators running. In another terminal, start the development servers.

```bash
npm run dev
```

Open http://127.0.0.1:5173. Use synthetic local accounts. Emulator data is temporary. [Environment setup](docs/ENVIRONMENT_SETUP.md) explains ports, email-action links, configuration, and recovery steps.

## Verification

```bash
npm run check:foundation
npm run typecheck
npm run lint
npm run format:check
npm run scan:secrets
npm run test:unit
npx --no-install playwright install chromium
npm run test:emulators
```

The emulator test command starts its own QA services and browser servers. Keep the QA ports listed in the environment guide free. The [M03 test report](docs/test-reports/M03_MEMORY_CHECKS.md) records the release's 230 functional cases and remaining limits. This documentation update does not establish new runtime or cloud verification.

## Code and design

- [API application](apps/api/src/app.ts) and [shared contracts](packages/contracts/src/index.ts)
- [Roadmap scheduling](apps/api/src/roadmaps/scheduler.ts)
- [Learning memory implementation](docs/MEMORY_MAP_ENGINE.md)
- [Credential encryption](apps/api/src/ai/vault.ts)
- [Security tests](tests/unit/security.test.ts)
- [Architecture](docs/SYSTEM_ARCHITECTURE.md), [requirements](docs/REQUIREMENTS_TRACEABILITY.md), and [known issues](docs/KNOWN_ISSUES.md)

## Release limits

The main release has no public deployment. Automated provider checks use local protocol fixtures. Compatibility with actual provider accounts, cloud IAM, production performance, and complete account erasure remains unverified. Mentor conversations, timed exams, file tools, and later analytics are outside the main release described here.

OpenAI, Gemini, Anthropic, and compatible text-provider protocols are supported by the connection settings. Provider processing requires configuration and user consent. Development-tool findings and native-build limitations are tracked in the known-issues document.

The [source brief](docs/source/MASTER_DEVELOPMENT_PROMPT.txt) records the requested product scope. Contributor instructions and the protected merge workflow are in [AGENTS.md](AGENTS.md).
