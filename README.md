# CrediSafe

CrediSafe is one product with two complementary clients:

- **Android:** the native, real-world driving telematics app. It records GPS and phone sensors, saves journeys locally, syncs evidence and receives server-authoritative XP/reward decisions.
- **Website:** the public product site and companion/demo experience. It supports profile/vehicle presentation, guided simulations, foreground-only browser GPS previews and reviewable video evidence. Browser previews are not verified driving results.

## Product contract

Only a **server-validated Android journey** can change confirmed lifetime XP, streaks, leaderboard ranking or spendable reward points. Browser GPS and website simulations are preview-only and never mint account rewards.

Android and website currently use separate identity/data systems (custom Android API + Neon versus Supabase). They share the same XP ruleset and user-facing definitions, but their account balances and trip histories are **not yet unified**. The website must not display its legacy web balance as Android-verified progress.

## Platform responsibilities

| Capability | Android | Website |
|---|---|---|
| GPS journey | Native foreground service | Foreground browser preview |
| Accelerometer / gyroscope / orientation | Yes | No |
| Mobility recognition | Android Activity Recognition | No |
| Road matching | Backend Valhalla / OSM | No verified road-limit decision |
| Safety-event corroboration | Server from persisted telemetry | Not available |
| XP rules | Local estimate + server authority | Illustrative preview only |
| Reward points | Server-confirmed ledger | Not issued |
| Leaderboard | Android verified ledger feed | Not connected yet |
| Reward redemption | Server-authoritative integration | Disabled |
| Video observations | Review evidence | Review evidence |

## Android journey flow

```text
Start journey
→ record GPS + motion sensors
→ persist locally
→ finish and classify journey
→ upload trip, events and telemetry
→ server corroborates evidence
→ VALIDATED or REJECTED
→ update immutable XP/reward ledgers
→ sync authoritative result to the phone
```

Interrupted journeys are retained as interrupted and do not earn XP.

## Website flow

```text
Run a presentation simulation or browser GPS preview
→ inspect route metrics and the shared XP_RULESET_V1 estimate
→ save the preview to web history
→ no account XP, streak, ranking or redeemable reward is credited
```

## Main functionality

- Cinematic public product website
- Android native telematics and road-context pilot
- User profile and vehicle management
- Local-first Android trip storage and offline sync
- Versioned safety and XP rules
- Server-side telemetry corroboration and idempotent ledgers
- Website guided simulation and browser route preview
- Trip history and explanatory XP breakdowns
- Python FastAPI vision service for reviewable video observations
- Local development and Supabase web modes

## Important safety rule

Video observations do not automatically reduce scores, remove rewards or punish a driver. Signal and lane violations require calibrated camera geometry. Low-confidence findings require review. Unknown or untrusted road speed limits never create speeding penalties.

## Getting started

- Website: read [START_HERE.md](START_HERE.md).
- XP contract: read [docs/XP_ENGINE.md](docs/XP_ENGINE.md).
- Website/Android identity and deployment separation: read [docs/WEB_PLATFORM_V3.md](docs/WEB_PLATFORM_V3.md).

## Useful website commands

```powershell
npm run dev:web
npm run dev:vision
npm run typecheck
npm test
npm run build
python -m unittest discover vision_service/tests
```
