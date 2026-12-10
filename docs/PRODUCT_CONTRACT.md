# CrediSafe Shared Product Contract v2

This contract defines the boundary between the native Android application and the website companion.

## Sources of truth

**Android + CrediSafe API + Neon is authoritative for real driving and confirmed progress.**

The Android application records GPS, accelerometer, gyroscope, orientation and mobility evidence. It persists journeys locally, uploads telemetry and receives an authoritative server decision. Only a server-validated Android journey can change confirmed XP, levels, streaks, leaderboard position or spendable reward points.

**The website is an account and evidence companion with an explicit link to the canonical Android account.**

Website sign-in remains on Supabase Auth during this transition. A user can explicitly authenticate and consent to link that identity to one Android account. When linked, the website reads verified trips, confirmed XP, levels and reward points from the Android API + Neon; the browser cannot write those values. Unlinked website users continue to see only their own Supabase profile and user-entered vehicle records. Browser GPS remains a session-only route preview; it is not a verified driving assessment and cannot create a safety score, XP, rewards or streaks.

The website contains no local sample account, sample vehicle, simulation generator, fake reward catalogue, synthetic progress, or placeholder leaderboard entries.

## Android verified XP and levels

Android uses `XP_RULESET_V1` as its preview/award ruleset. The Android API remains the only authority that confirms awards. The Android backend independently checks persisted telemetry, mobility and event evidence before confirming a result.

The numeric level formula is:

`XP required for Level L = round(100 × (L - 1)^1.5)`

The website does not calculate XP or levels. For an explicitly linked account, it displays the server-confirmed Android/Neon level and progression read-only. For unlinked accounts, it does not infer or copy Android progress.

## Authority rules

| Data source | Can be stored? | Verified safety result? | Confirmed XP/rewards? |
|---|---|---|---|
| Android trip awaiting validation | Yes | Pending | No |
| Android trip validated by server | Yes | Server-authoritative | Yes |
| Android trip rejected by server | Yes | Server decision | No |
| Interrupted Android recording | Yes, as interrupted | No | No |
| Actual browser GPS capture | Route metrics only | No | No |

Browser GPS route data must never update account lifetime XP, reward balance, streak, level, leaderboard rank or voucher claims.

## Website data rules

- Authenticated profile data must come from the signed-in Supabase user.
- Vehicle records must come from that user's Supabase rows. User-entered details are not official vehicle verification.
- Website route history includes previously stored browser GPS captures only; old simulation rows are excluded.
- When Supabase is unconfigured or an account cannot be loaded, show an explicit unavailable state. Never substitute local demo data.
- The website reads the canonical Android XP/reward ledger only after explicit account linking; it never imports or writes ledger entries.
- Website voucher issuance is disabled. The web claim endpoint must not call the legacy Supabase voucher RPC.

## Identity and data boundaries

- Android uses its custom API authentication and Neon user IDs.
- Website uses Supabase Auth and Supabase profile IDs.
- These IDs are not interchangeable.
- Do not merge accounts based on matching email text alone.
- The explicit account-link bridge binds one authenticated Supabase subject to one Android user with replay-resistant signed requests and consent.
- Linked website views read the Android server's validated trips and ledgers; no trip or reward rows are copied and no XP is re-awarded.

Until a user links the two accounts, their histories and balances remain separate.

## Reliability and privacy

- Every Android trip, event, sample, statistic and export must be scoped to the signed-in user.
- Browser route capture must require explicit browser location permission and remain foreground-only. It remains in-session only until a safe dedicated storage contract is deployed.
- Precise GPS and raw sensor data must only be shared according to the trip-consent and retention policy.
- Unknown road limits must remain unknown; they must not create penalties.
- Video verification and computer-vision analysis are outside the current product scope. Legacy video-analysis tables from earlier Supabase migrations are not queried by this application; this cleanup does not delete previously stored records or alter the live database.
- Driving scores are pilot outputs, not certified insurance, legal or crash-risk assessments.

## Release gates

A release is not considered production-ready until:
1. Android unit, backend unit and type checks pass.
2. Android debug build succeeds.
3. User isolation and process-death recovery tests pass.
4. XP/reward ledger idempotency and reconciliation tests pass.
5. Web database policies and reviewed migrations are verified against the deployed Supabase project (completed on 2026-12-05).
6. Android is tested on physical phones across supported vendors.
7. GPS, sensor and mobility decisions are calibrated against independently labelled real-world journeys.


## Current rollout release

As of 2026-12-10, the current signed Android release is **Beta 4.8** (`2.7.0-beta.4.8`, versionCode `36`). The fused GPS-fix timestamp contract introduced in Beta 4.4 remains required: the server's `GPS_METRICS_RULESET_V1` derives reward-bearing distance and evidence-covered duration from persisted GPS fixes, not client summaries.

Beta 4.8 retains the explicit trip-classification serialization fix introduced in Beta 4.7 and adds resumable, checksummed telemetry chunks for large journeys. The backend assembles a complete chronological evidence stream before trip finalization; incomplete or corrupt uploads cannot be scored. Trip finalization still commits the authoritative trip decision, XP ledger, reward ledger and account totals atomically. Safe request references and transaction-stage diagnostics improve investigation of failures without exposing SQL parameters.

Android and the linked website now reconcile vehicles against one account-owned Neon registry using stable IDs, registration, make, model, type and primary state. The native map uses a lifecycle-safe MapLibre view with visible load status and retry. The account bridge uses a durable Neon subject mapping and HMAC-signed server-to-server requests; normal website sign-out no longer requires Android credentials again. XP and reward points remain server-authoritative; the website can only read verified results. Historical journeys missing GPS-fix timestamps cannot be repaired by retrying and may need to be re-recorded.

The signed Beta 4.8 installer is published on the website download page and GitHub Releases. It retains the same application ID and signing certificate as Beta 4.7, so it can be installed as an in-place update without uninstalling or clearing local data.

The website account-link bridge and Supabase least-privilege contract are implemented; the reviewed Supabase migrations have been applied to production. Production acceptance is still pending a real device journey through Render/Neon/website and a successful Owner MFA/AAL2 admin session. A checksum proves payload integrity, not physical sensor authenticity; device attestation and independent real-world calibration remain separate gates.
