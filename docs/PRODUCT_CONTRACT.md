# CrediSafe Shared Product Contract v2

This contract defines the boundary between the native Android application and the website companion.

## Sources of truth

**Android + CrediSafe API + Neon is authoritative for real driving and confirmed progress.**

The Android application records GPS, accelerometer, gyroscope, orientation and mobility evidence. It persists journeys locally, uploads telemetry and receives an authoritative server decision. Only a server-validated Android journey can change confirmed XP, levels, streaks, leaderboard position or spendable reward points.

**The website is an account and evidence companion.**

The website manages a separate Supabase profile, user-entered vehicle details, in-session browser GPS route measurements and uploaded video-analysis records. A browser GPS capture contains location measurements only. It is not a verified driving assessment and does not generate a safety score, XP, rewards or streaks.

The website contains no local sample account, sample vehicle, simulation generator, fake reward catalogue, synthetic progress, or placeholder leaderboard entries.

## Android verified XP and levels

Android uses `XP_RULESET_V1` as its preview/award ruleset. The Android API remains the only authority that confirms awards. The Android backend independently checks persisted telemetry, mobility and event evidence before confirming a result.

The numeric level formula is:

`XP required for Level L = round(100 × (L - 1)^1.5)`

The website does not calculate or display XP previews or Android levels because its Supabase identity is not linked to the Android/Neon identity.

## Authority rules

| Data source | Can be stored? | Verified safety result? | Confirmed XP/rewards? |
|---|---|---|---|
| Android trip awaiting validation | Yes | Pending | No |
| Android trip validated by server | Yes | Server-authoritative | Yes |
| Android trip rejected by server | Yes | Server decision | No |
| Interrupted Android recording | Yes, as interrupted | No | No |
| Actual browser GPS capture | Route metrics only | No | No |
| Uploaded video analysis | Reviewable evidence | No automatic driving decision | No |

Browser GPS route data must never update account lifetime XP, reward balance, streak, level, leaderboard rank or voucher claims.

## Website data rules

- Authenticated profile data must come from the signed-in Supabase user.
- Vehicle records must come from that user's Supabase rows. User-entered details are not official vehicle verification.
- Website route history includes actual browser GPS captures only; old simulation rows are excluded.
- Video-analysis history includes stored analyses belonging to the signed-in user.
- When Supabase is unconfigured or an account cannot be loaded, show an explicit unavailable state. Never substitute local demo data.
- The website does not read or display the unlinked Android XP/reward ledger.
- Website voucher issuance is disabled. The web claim endpoint must not call the legacy Supabase voucher RPC.

## Identity and data boundaries

- Android uses its custom API authentication and Neon user IDs.
- Website uses Supabase Auth and Supabase profile IDs.
- These IDs are not interchangeable.
- Do not merge accounts based on matching email text alone.
- A unified account requires explicit account linking, verified ownership, a shared user mapping and a single server-authoritative XP/reward ledger.

Until that integration exists, web and Android histories and balances remain separate.

## Reliability and privacy

- Every Android trip, event, sample, statistic and export must be scoped to the signed-in user.
- Browser route capture must require explicit browser location permission and remain foreground-only. It remains in-session only until a safe dedicated storage contract is deployed.
- Precise GPS and raw sensor data must only be shared according to the trip-consent and retention policy.
- Unknown road limits must remain unknown; they must not create penalties.
- Video observations remain review evidence until calibrated and independently validated.
- Driving scores are pilot outputs, not certified insurance, legal or crash-risk assessments.

## Release gates

A release is not considered production-ready until:
1. Android unit, backend unit and type checks pass.
2. Android debug build succeeds.
3. User isolation and process-death recovery tests pass.
4. XP/reward ledger idempotency and reconciliation tests pass.
5. Web database policies and reviewed migrations are verified against the deployed Supabase project.
6. Android is tested on physical phones across supported vendors.
7. GPS, sensor and mobility decisions are validated against independently labelled real-world journeys.
