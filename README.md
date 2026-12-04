# CrediSafe

CrediSafe is one product with two complementary clients:

- **Android:** the native driving app. It records GPS and phone-motion evidence, persists journeys locally, syncs telemetry and receives server-authoritative validation and reward decisions.
- **Website:** the account and evidence companion. It manages authenticated profile and vehicle details, can capture and summarize browser GPS routes in the current page session, and hosts reviewable video analysis.

## Product contract

Only a **server-validated Android journey** can change confirmed lifetime XP, streaks, levels, leaderboard ranking or spendable reward points. Browser GPS is a location capture only; it does not produce a verified safety score or account progression.

The website does not create sample profiles, sample vehicles, simulated trips, synthetic XP, voucher examples, local demo accounts or placeholder leaderboard entries. When Supabase is not configured or an account cannot be loaded, the app reports that state instead of inventing data.

Android and website currently use separate identity/data systems (custom Android API + Neon versus Supabase). Their verified account balances and trip histories are **not yet unified**. The website hides Android-only progression until a secure read-only ledger bridge is implemented.

## Platform responsibilities

| Capability | Android | Website |
|---|---|---|
| GPS journey | Native foreground service | Optional browser route capture |
| Accelerometer / gyroscope / orientation | Yes | No |
| Mobility recognition | Android Activity Recognition | No |
| Road matching | Backend Valhalla / OSM | No verified road-limit decision |
| Safety-event corroboration | Server from persisted telemetry | Not available |
| Confirmed XP and levels | Android server ledger | Not displayed |
| Reward points | Android server ledger | Not displayed |
| Leaderboard | Verified Android feed | Not connected |
| Reward redemption | Android integration boundary | Not available |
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
→ update authoritative XP/reward ledgers
→ sync confirmed result to the phone
```

Interrupted journeys remain classified as interrupted and do not earn XP or rewards.

## Website capabilities

- Authenticated profile and vehicle details.
- In-session browser GPS route measurement only; no server persistence.
- Video upload and reviewable computer-vision evidence.
- Authenticated account data loaded from Supabase.
- No local demo fallback, sample account, synthetic route or website XP calculation. New browser GPS captures are not sent to the legacy XP-coupled trip RPC or persisted.

## Important safety rule

Video observations do not automatically reduce scores, remove rewards or punish a driver. Signal and lane violations require calibrated camera geometry. Low-confidence findings require review. Unknown or untrusted road speed limits never create speeding penalties.

## Getting started

- Website: read [START_HERE.md](START_HERE.md).
- XP contract: read [docs/XP_ENGINE.md](docs/XP_ENGINE.md).
- Product identity and platform separation: read [docs/PRODUCT_CONTRACT.md](docs/PRODUCT_CONTRACT.md).

## Useful website commands

```powershell
npm run dev:web
npm run dev:vision
npm run typecheck
npm test
npm run build
python -m unittest discover vision_service/tests
```
