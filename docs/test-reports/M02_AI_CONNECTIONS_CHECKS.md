# M02 AI connections checks — 2026-12-02

Scope: the owner-requested provider/model integration option. M02 curriculum, onboarding
and roadmaps remain incomplete; no M02 completion tag is authorized by this partial result.

Implemented: native OpenAI/Gemini/Anthropic and OpenAI-compatible text adapters, selectable
model IDs, verified-user consent, encrypted owner-scoped credential save/reuse/delete,
sanitized status and bounded connection testing. Presets: OpenAI, Gemini, Anthropic,
OpenRouter, Groq; additional operator-approved protocol-compatible endpoints are supported.
No live provider, production cloud or universal model-compatibility claim is made.

| Check | Actual result |
|---|---|
| Strict TypeScript build/typecheck and ESLint | Passed |
| Backend policy/schema/protocol unit cases | 47/47 passed |
| Firebase integration plus unit suite | 58/58 passed (47 unit, 11 integration) |
| V8 covered backend/contracts | 100% lines/statements/functions; 94.3% branches; 90% global gates passed |
| Secretlint | Passed, no findings |
| Full Chromium regression | 4/4 passed, including AI save/reload/test/delete, account isolation, provider-change key/consent reset, desktop/mobile axe |
| Exact-head remote CI/PR | Pending publication |
| Real provider/model credentials, quotas and billing | Not run; synthetic fixture only |

Security cases include randomized authenticated encryption, tampered/cross-owner/provider
ciphertext rejection, no secret/ciphertext in API status or metadata logs, strict DTO/URL/
header injection rejection, verification and consent gates, key requirement on provider/
endpoint changes, quota rejection before provider calls, configuration-change races,
HTTP error sanitization, redirects disabled, network/JSON/empty/oversized response failures,
protocol-specific request and response mapping, real denied client rules, owner isolation,
atomic probe quota competition, daily cap and day rollover. Native operations/file startup
helpers are not included in the coverage metric; encryption and policy/repository/transport
logic are included. No exclusions or weakened thresholds were used to pass these gates.

First browser launch found existing development listeners on 3001/5173. They were
preserved; tests use API 3101, web 5183 and fixture 8181 with an explicit dev proxy.
Vite 8's project lock also rejected a second dev instance; QA uses its supported
--bypass-lock option, while separate ports and non-reused servers retain isolation.
No existing process was killed, and no branch protection was bypassed.

Test fixture serves only local synthetic requests in APP_ENV=test and has no live API
key. Provider errors/model output are never reflected directly in the UI. Local key file
permissions were independently checked as 0600; contents were not printed.

Final complete command: npm run test:emulators with the pinned local Playwright cache.
58 backend/unit/integration cases and all four Chromium journeys passed. Final coverage
remained 100% lines/statements/functions, 94.3% branches. The settings page passed axe
WCAG 2.0/2.1/2.2 AA tags at desktop and 390px mobile with no horizontal overflow.
Screenshots .local/qa/ai-connections-desktop.png and ai-connections-mobile.png were
visually inspected; they contain only synthetic fixtures and remain ignored.

A select-label locator was corrected to use the accessible combobox role. A later cold
emulator run exposed an unnecessary Google metadata credential probe; local Firebase
initialization now uses the SDK-supported METADATA_SERVER_DETECTION=none. Cloud mode
is unaffected. All original assertions and timeouts were retained; the final run had
no metadata warning. Provider-change UI now clears pending keys and resets consent.
