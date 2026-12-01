# CompetencyPrep AI

An educational SaaS project for personalized learning, exam preparation and technical
placements. The architecture supports multiple curricula and independent learning goals.

**Current stage: Milestone 0 — architecture and planning. No application exists yet.**
The complete brief is preserved in [the source request](docs/source/MASTER_DEVELOPMENT_PROMPT.txt).

Start with [AGENTS.md](AGENTS.md), [current status](docs/CURRENT_STATUS.md) and
[handover](docs/HANDOVER.md). The [requirements matrix](docs/REQUIREMENTS_TRACEABILITY.md)
maps the full scope to milestones; [system architecture](docs/SYSTEM_ARCHITECTURE.md)
and [decisions](docs/decisions/ADR-001-modular-architecture.md) describe the foundation.

Run the local foundation checks with Python 3.11 or later:

```sh
python3 scripts/verify_foundation.py
```

This checks documentation, traceability, curriculum preservation, links, machine state,
cost arithmetic and common secret patterns. It is not an application test suite.
Frontend, API and Firebase emulator commands will be introduced and verified in M01.
No cloud resources, billing accounts or deployments have been activated.
