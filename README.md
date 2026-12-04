# CrediSafe

CrediSafe is one product with two complementary clients:

- **Android:** the native driving app. It records GPS and phone-motion evidence, persists journeys locally, syncs telemetry and receives server-authoritative validation and reward decisions.
- **Website:** the account companion. It manages authenticated profile and vehicle details and can measure actual browser GPS route metrics in the current page session.

## Product contract

Only a **server-validated Android journey** can change confirmed lifetime XP, streaks, levels, leaderboard ranking or spendable reward points. Browser GPS is a location capture only; it does not produce a verified safety score or account progression.

The website does not create sample profiles, sample vehicles, simulated trips, synthetic XP, voucher examples, local demo accounts or placeholder leaderboard entries. When Supabase is not configured or an account cannot be loaded, the app reports that state instead of inventing data.

Android and website retain their existing sign-in providers during the transition, but an explicit secure account-link bridge now connects a Supabase website subject to one canonical Android account. Linked website dashboards read only server-validated Android trips and ledger totals. Matching email addresses never merge accounts automatically; see [docs/UNIFIED_ACCOUNT_BRIDGE.md](docs/UNIFIED_ACCOUNT_BRIDGE.md).

## Platform responsibilities

| Capability | Android | Website |
|---|---|---|
| GPS journey | Native foreground service | Optional browser route preview |
| Accelerometer / gyroscope / orientation | Yes | No |
| Mobility recognition | Android Activity Recognition | No |
| Road matching | Backend Valhalla / OSM | No verified road-limit decision |
| Safety-event corroboration | Server from persisted telemetry | Not available |
| Confirmed XP and levels | Android server ledger | Read-only when explicitly linked |
| Reward points | Android server ledger | Read-only when explicitly linked |
| Leaderboard | Verified Android feed | Not connected in current web release |
| Reward redemption | Android integration boundary | Not available |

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
- In-session browser GPS route measurement only; no server persistence for new captures.
- Authenticated account data loaded from Supabase.
- No local demo fallback, sample account, synthetic route or website XP calculation.
- No PWA install prompt, offline app shell or video-verification feature.

## Unified account transition

See [docs/UNIFIED_ACCOUNT_BRIDGE.md](docs/UNIFIED_ACCOUNT_BRIDGE.md) for the identity/data contract, secure account-link flow, additive Neon migration, environment variables, acceptance matrix and rollback plan. Supabase remains the transitional website sign-in provider; Android/Neon remains authoritative for verified trips and rewards.

## Important safety rule

Video verification and computer-vision analysis are not part of the current product scope. Unknown or untrusted road speed limits never create speeding penalties.

## Getting started

- Website: read [START_HERE.md](START_HERE.md).
- XP contract: read [docs/XP_ENGINE.md](docs/XP_ENGINE.md).
- Product identity and platform separation: read [docs/PRODUCT_CONTRACT.md](docs/PRODUCT_CONTRACT.md).

## Useful website commands

```powershell
npm run dev:web
npm run typecheck
npm test
npm run build
```
