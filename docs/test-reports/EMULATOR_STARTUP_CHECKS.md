# Local emulator startup diagnosis — 2026-12-05

Result: reproduced the reported error and verified healthy existing services. This is
an environment check, not another milestone completion or live-model evaluation.

A second startup against development ports exits 1 with:
`Could not start Authentication Emulator, port taken.` Auth 9099, Firestore 8080 and
Storage 9199 are already bound by the existing preview suite. The duplicate launcher also
tries alternate hub/logging ports 4401/4501 because 4400/4500 are occupied. Its shutdown
message refers to that failed startup attempt; the original suite remains running.

Confirmed the port-owning processes descend from the preview CLI using
/tmp/competencyprep-m04-preview.json. Hub4400 reports Auth 9099, Firestore 8080 and
Storage 9199. Web 5173 and API 3001 both return 200. Host-level checks are required: the
restricted executor has a separate network view and can misleadingly show no listeners.

With a fresh synthetic fixture, verified Auth account creation/sign-in, protected API
identity plus owner profile read/write, Storage upload/download/delete and rejection of
an unauthenticated Storage write. Removed only the diagnostic account/profile/object
and its rate-window records. No existing user/account/provider credential was inspected
or removed, no rules were overwritten and no working service was restarted.

A clean independent startup on QA ports 9299/8280/9399 with hub 4410 succeeded under the
already-installed Java 21. Auth/Firestore health and the Storage rules endpoint passed;
the QA launcher exited 0 and cleaned up its own processes. The development suite was
retained. This isolates the failure to launching two suites on the same development ports.

Separate log noise: Java 25 emits sun.misc.Unsafe deprecation warnings that the CLI labels
as a rules-runtime warning. The active suite passes functional checks despite those
messages. The isolated Java 21 run had no such Unsafe warning. Java 21 is already used in
CI; nothing was installed or upgraded. See [Java launcher reference](https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html).

Resolution: use the existing development suite and open http://127.0.0.1:5173.
Start one development suite per port set. Use firebase.qa.json for independent tests.
The emulator dashboard is disabled in firebase.json; its absence is separate from the
reported port conflict. Keep active emulator data and running services intact during
Claude/Gemini configuration. No cloud deployment or paid provider request occurred.

Local diagnostic logs are in /tmp/competencyprep-emulator-health.log,
/tmp/competencyprep-emulator-reproduction.log and /tmp/competencyprep-emulator-isolated-startup.log. The report records sanitized findings. Diagnostic helper
scripts and emulator logs are under ignored .local/diagnostics. Raw CLI logs may contain
local account-action information; do not commit or share them as public evidence.
