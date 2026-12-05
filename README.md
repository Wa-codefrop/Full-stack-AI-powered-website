# CompetencyPrep AI

A curriculum-based education SaaS for learning, exam preparation and technical placements.
The full scope is preserved in [the source request](docs/source/MASTER_DEVELOPMENT_PROMPT.txt).

M00 architecture, M01 authentication, M02 curriculum/roadmaps and M03 learning memory are complete with
verified CI, protected merges and remote completion tags.
AI connections are available under Settings: choose your provider/model and securely save
your API key. M02 includes source-backed curricula, optional preferences and persisted
roadmaps. Mentor, assessed mastery, timed exams and file tools follow in later milestones.
M04 AI mentor is implemented under verification; real-model evaluation and release gates
remain open. See the current status document.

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

The test command owns separate QA emulators and browser servers. Development services
can stay running; keep QA ports 9299/8280/9250/9399/4410/4510 and 5183/3101/8181 free. In a restricted sandbox, local socket checks need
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
exam engine remains planned for M05. See [source-backed specification](docs/NSCT_2027_TEST_PATTERN.md).

The **Curriculum library** (/curriculum) now includes all ten programmes’ course outlines
and CLOs. **Learning preferences** (/preferences) are optional, editable and owner-scoped.
See [implementation and source limits](docs/CURRICULUM_AND_PREFERENCES.md).
**Study roadmaps** (/roadmaps) supports manual, deterministic, AI/hybrid and historical
53-day template plans. Adjust study/rest days, budgets, commitments, prerequisites and
custom tasks; review infeasible work; approve proposed date changes. Seven views,
completion checklists, duplication/pause/archive, printable PDF and SVG image export
use persisted owner-scoped records. AI advice uses your saved connection only with
explicit consent. See [roadmap implementation](docs/ROADMAP_ENGINE.md) and
[verification and limits](docs/test-reports/M02_ROADMAP_ENGINE_CHECKS.md).

**Learning memory** (/memory-maps) is the verified M03 implementation. Create
a versioned map, explore subjects/topics in the interactive graph or accessible list,
record optional notes/confidence/study and review evidence-based progress. Mastery is
separate from self-reported completion and estimated retention. Missing quiz/mentor data
is shown honestly. See [memory engine](docs/MEMORY_MAP_ENGINE.md) and
[acceptance evidence](docs/test-reports/M03_MEMORY_CHECKS.md). Protected merges, main CI and the annotated remote completion tag are verified.

**AI mentor** (/mentor) creates saved topic lessons with everyday explanation, technical
breakdown, examination radar, interview angle and formative scenario/practical checkpoints.
Choose a mode/language, review private-context consent and explicitly request responses
through your saved provider. Follow-ups, safe code/tables/math/diagrams, usage limits,
reports and conversation deletion are implemented. Practice never grants mastery; actual
assessed grading remains M05. Read [mentor behavior](docs/MENTOR_ENGINE.md),
[local checks](docs/test-reports/M04_MENTOR_CHECKS.md) and
[required real-model evaluation](docs/PROVIDER_EVALUATION.md). M04 is not Complete.
