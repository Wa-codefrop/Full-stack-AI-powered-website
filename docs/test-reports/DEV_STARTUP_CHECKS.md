# Development startup checks — 2026-12-05

Status: startup checks and full isolated regression passed.

## Reproduction and cause

The owner's emulator screenshot was a duplicate-launch port collision, documented in
EMULATOR_STARTUP_CHECKS.md. The existing emulators remained healthy throughout this work.
A second `npm run dev:web` likewise failed with `Port 5173 is already in use`.
The old root dev command rebuilt shared contracts before discovering the occupied ports,
which could also reload the already-running API during evaluation.

Two additional issues were reproduced. The API uses Express 5: its listen callback
receives binding errors. The old callback ignored that argument, emitted server_started
on occupied port 3001, then exited zero. The installed Express source and
[Express 5 migration guide](https://expressjs.com/en/guide/migrating-5/#app.listen)
confirm this callback behavior. Separately, Node's native watch parent hit an
FSEventWrap assertion during controlled timeout shutdown. This was a shutdown crash,
not evidence that the original healthy API had failed to start. The optional root
`.env not found` message is informational; local defaults work without that file.

## Changes

- Root dev now checks loopback web 5173 and configured API PORT before building.
  When both respond with this application's public signatures it prints the existing
  URL and exits zero without a build or a second process. Partial/foreign port occupancy
  exits one with a clear message. It never stops another process or changes ports.
- PORT comes from the process environment, optional root .env, then default 3001.
  The launcher reads only PORT from .env; backend credentials are not loaded into
  the web child. Invalid values and collision with web port 5173 fail explicitly.
- Fresh starts still build contracts and launch both services with concurrently.
  Signals are forwarded to its own controller. The API watcher now uses the already
  installed tsx watch command. No dependency, version or lockfile change.
- API binding errors emit sanitized server_start_failed/PORT_IN_USE and exit one;
  successful binding alone emits server_started. Existing request limits remain.

## Executed checks

Fresh root startup returned 200 for the web page, direct API health and Vite API proxy.
A repeated root dev command exited zero; contracts/dist/index.js modification time was
unchanged. PORT=invalid and PORT=5173 exited one. With the web already running and
PORT=3101 free, partial occupancy exited one before a build. A direct nonwatch API
start on occupied 3001 emitted PORT_IN_USE, no server_started, and exited one.
The tsx watcher handled the occupied-port child and controlled SIGTERM without the
native assertion. Fresh root startup and targeted SIGTERM released 5173/3001;
9099/8080/9199 stayed listening. The repaired preview was then restarted and all three
public health probes passed; a repeated dev command again skipped rebuilding.

The original preview controller was verified by PID, arguments and repository working
directory before targeted shutdown. Only web/API were reloaded. The existing Firebase
suite, local accounts, stored provider credentials and ignored vault key were preserved.
No private record inspection, provider request, package installation or deployment.

Typecheck, lint, format and complete build pass. Unit suite: 184/184 passed.
Isolated Java 21 Firebase regression: 291 backend cases (184 unit + 107 integration)
and all thirteen Chromium journeys passed, 304 unique product cases. Coverage remains
99.42% lines / 97.05% branches with unchanged thresholds. QA cleaned up only its own
processes. Foundation checks, 30 integrity/private-artifact guards and secret scan pass.
A synthetic unrelated API on 3102 was also rejected before a build. Existing bundle-size/compiler
warnings remain documented in M04_MENTOR_CHECKS; they do not fail the build.
Manual startup probes are not additional product acceptance cases or real-model evidence.

Local logs: /tmp/competencyprep-dev-api-reproduction.log, dev-api-bind.log,
dev-api-fixed-bind.log, dev-api-fixed-watch.log, dev-fixed-startup.log,
dev-fixed-preview.log, dev-unit.log and dev-regression.log, each with the
competencyprep- prefix. These private diagnostic logs are not committed. The running
preview now uses dev-fixed-preview.log; original emulator log remains unchanged.

M04 remains In Progress in draft PR 15, pending selected Claude/Gemini model evaluation
and protected release gates. No M04 completion tag or M05 work.
