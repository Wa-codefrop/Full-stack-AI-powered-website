# CompetencyPrep AI

A curriculum-based education SaaS for learning, exam preparation and technical placements.
The full scope is preserved in [the source request](docs/source/MASTER_DEVELOPMENT_PROMPT.txt).

M00 architecture and M01 authentication are complete with verified CI/merges/tags.
AI connections are available under Settings: choose your provider/model and securely save
your API key. M02 curriculum and roadmaps are pending; mentor, exams and file tools follow
in later milestones; this checkpoint does not implement those features.

Use Node 24 (>=24.12), npm and Java >=21. No Firebase account, billing or AI key is
needed for local development. From the repository root:

```sh
npm ci --ignore-scripts
npm run build
npm run emulators
```

Keep the emulators running; in another terminal run `npm run dev`, then open
http://127.0.0.1:5173. Accounts and emails are synthetic/local. Emulator data is ephemeral.
See [environment setup](docs/ENVIRONMENT_SETUP.md) for recovery links, checks and configuration.

```sh
npm run check:foundation
npm run typecheck
npm run lint
npm run format:check
npm run scan:secrets
npm run test:unit
npx --no-install playwright install chromium
npm run test:emulators
```

The emulator test command owns its emulator processes and browser servers; stop manually
started servers before running it. In a restricted sandbox, local socket checks need
network/socket permission. No deployment happens on push.

Read [AGENTS.md](AGENTS.md), [current status](docs/CURRENT_STATUS.md), [handover](docs/HANDOVER.md)
and the [requirements matrix](docs/REQUIREMENTS_TRACEABILITY.md) before continuing work.

AI connections support OpenAI, Gemini, Anthropic and OpenAI-compatible text services.
See [setup and compatible endpoints](docs/ENVIRONMENT_SETUP.md) and
[the security/test evidence](docs/test-reports/M02_AI_CONNECTIONS_CHECKS.md).
Real provider-account validation is separate from the automated local fixture checks.

The **Test pattern** page (/exam-pattern) follows the supplied NSCT 2027 framework:
120-minute approximately 50–70 MCQ Part A plus a separate 30-minute prompt task. Browse
programme-specific courses and marking guidance. This is a pattern reference; the full
exam/roadmap engine remains in progress. See [source-backed specification](docs/NSCT_2027_TEST_PATTERN.md).

The **Curriculum library** (/curriculum) now includes all ten programmes’ course outlines
and CLOs. **Learning preferences** (/preferences) are optional, editable and owner-scoped.
See [implementation and source limits](docs/CURRICULUM_AND_PREFERENCES.md).
Roadmap creation and scheduling remain in progress.
