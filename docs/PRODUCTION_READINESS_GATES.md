# CrediSafe production-readiness gates

**Goal:** one integrated product with verified contracts across Android, the API, Neon, the website, Supabase Auth and the Admin Control Center.

A green build or healthy deployment is necessary, but does not prove a real journey was captured, validated, accounted for and displayed correctly.

## System-of-record contract

| Concern | Authority | Website / Supabase role |
|---|---|---|
| Website identity | Supabase Auth | Sign-in, confirmation, recovery and website session |
| Android identity and sessions | Android API + Neon | Explicitly linked to website identity; never auto-merged by email |
| Vehicle data | Neon for linked accounts | Unlinked website vehicles are user-entered and unverified |
| Trip and telemetry evidence | Android app -> Render API -> Neon | Browser GPS is a local preview only |
| Trip validation and safety score | Render backend | Website displays server decisions read-only |
| XP, levels and reward points | Neon ledgers | Website displays balances; cannot mint or redeem |
| Admin identity | Supabase Auth with MFA/AAL2 | Separate from driver identity |
| Admin authorization and audit | Neon Admin Control Plane | Backend verifies role and writes immutable audit events |

There is no official FASTag, fuel-cashback, insurance, government vehicle-registry or legally certified driving-score integration yet. These must not be presented as connected services.

## Release gates

### 1. Source and CI integrity
- [x] Website and Android repositories are on the intended main commits: website `72dfe8aa` and Android `459692e9`.
- [x] Website CI and Android CI, backend tests/typecheck, dependency audits and Android debug build pass on the merged release commits.
- [x] API contract, `GPS_METRICS_RULESET_V1`, `SAFETY_RULESET_V2_PILOT`, `XP_RULESET_V1`, and Android Beta 4.4 are documented together.
- [ ] No unreviewed local-only configuration or secret is required to reproduce production.

### 2. Website identity and account linking
- [ ] New Supabase signup creates one Auth user and one profile row.
- [ ] Confirmation email is received and confirmation callback completes.
- [ ] Existing-user login, password recovery and password reset work.
- [ ] Explicit link flow binds exactly one Supabase identity to exactly one Android identity.
- [ ] Link nonce is one-time, short-lived and replay-resistant.
- [ ] Session refresh, logout, revocation and account-link conflict paths are tested.
- [ ] A linked website session never falls back to Supabase data if Android API is unavailable.

### 3. Android trip and telemetry pipeline
- [ ] A real supported Android device records GPS and motion evidence with permissions granted.
- [ ] Trip creation, telemetry upload, checksum/size/sample validation, event upload and completion succeed.
- [x] Backend validation calculates distance/duration from persisted timestamped GPS fixes and uses server-side scoring; client-reported distance/duration do not determine XP.
- [x] Code-level checks reject missing GPS-fix timestamps, impossible segments, long coverage gaps, timestamp conflicts/regressions and insufficient evidence; device authenticity still requires separate validation.
- [ ] Trip completion retry is idempotent and cannot issue duplicate XP/reward-ledger entries.
- [ ] Rejected/ineligible journeys do not award progression.

### 4. Neon ledger and website synchronization
- [ ] One validated Android trip creates expected Neon trip, telemetry, XP-ledger and reward-ledger records.
- [ ] User totals and level reconcile exactly with their ledgers.
- [ ] Linked website displays same trip ID, status, score, ruleset, XP and points from the Android web API.
- [ ] Refreshing website does not create or mutate a trip or ledger.
- [ ] API outage, expired Android session and link revocation fail closed without stale/fallback data.

### 5. Supabase security and schema control
- [x] Existing Supabase Auth users and profiles were reconciled without deleting or recreating accounts.
- [x] Verified in production: authenticated users cannot update XP/reward/level/streak fields or vehicle verification state.
- [x] Verified in production: anonymous core-table reads are revoked and RLS remains enabled.
- [x] Verified in production: legacy trip-award and reward-claim RPCs are not executable by `anon` or `authenticated`.
- [x] Legacy XP/reward RPCs are replaced with non-awarding SECURITY INVOKER functions and their execute privileges are revoked.
- [ ] New signup, profile edit and vehicle creation are still awaiting a real authenticated browser acceptance test after permission changes.
- [x] Supabase migration baseline is reconciled to the repository's six exact versions.

**Supabase production repair (2026-12-05):** The live schema was verified before restoring migration history. Applied versions are `202606210001`, `202606250002`, `202606250003`, `202610260001`, `202612040001`, and `202612050001`. The three forward migrations are applied; production privilege checks confirmed anonymous reads and client-side XP/reward writes are disabled. Profile/Auth row counts were 1/1, with no orphan Auth user. No trips, XP transactions or reward claims existed at audit time.

### 6. Admin Control Center
- [ ] Actual Owner sign-in reaches AAL2 with MFA (an active OWNER membership exists; MFA enrollment and AAL2 acceptance remain untested).
- [x] Neon contains one active OWNER membership; real in-browser role enforcement still needs acceptance.
- [ ] Each role can access only its intended actions.
- [ ] Mutations require reason and operation ID, are idempotent and write immutable audit events.
- [ ] Session revocation, suspension, XP-adjustment limits, config allow-list and last-owner protection are tested.
- [ ] Legacy bridge endpoints are verified or removed; no unverified endpoint is treated as healthy.

### 7. Production operations
- [ ] Render health-check path is configured: the service currently has no healthCheckPath, although `/health` is implemented.
- [ ] Cold start, database outage, API timeout and dependency failure are observable and fail safely.
- [ ] Logs never contain passwords, tokens, full GPS traces or unnecessary personal data.
- [ ] Backups and restore procedure are tested, not merely configured.
- [ ] Error-rate, latency, database saturation and deploy-failure alerts are enabled.
- [x] Current availability constraint is documented: Render Free plan, one instance; do not treat it as a high-availability production tier.

## Minimum end-to-end acceptance run

Use one controlled test account and one supported Android device. Complete one genuine drive meeting the active XP ruleset's distance, duration and evidence thresholds. Record its generated trip ID and verify:

1. Android uploads the trip and evidence.
2. Render stores the trip and telemetry in Neon.
3. Backend independently validates or rejects it.
4. A validated trip writes one XP-ledger and one reward-ledger entry.
5. User totals and level reconcile with the ledgers.
6. After explicit account linking, the website displays the same authoritative values.
7. Retrying completion does not duplicate awards.
8. Admin Control Center sees the same records and records any administrative action in its audit trail.

Browser GPS, seeded data, simulation or manually edited balances do not satisfy this acceptance run.

## Latest audited evidence

- [x] Website production deployment reported READY.
- [x] Render backend deployment reported LIVE.
- [x] Website CI and Android CI passed on latest audited commits.
- [x] Website linked-account read path fails closed and reads Android API.
- [x] Website browser GPS preview and reward route do not write authoritative trips, XP or points.
- [ ] Real Android journey has not yet been completed and verified end to end.
- [x] Supabase production security alignment and Auth/profile reconciliation are applied and verified.
- [x] Supabase historical migration baseline is reconciled and recorded.
- [ ] Real Owner MFA/AAL2 login and actual Admin mutation/audit acceptance are pending.
- [ ] Render health-check path is unconfigured; production alerting, backup-restore testing and operational SLOs remain pending.

**Release decision (2026-12-05):** core code, Neon ledger contract, Supabase security and signed Beta 4.4 are deployed. This is still a controlled pilot, not unrestricted real-world acceptance. The missing proof is a genuine Beta 4.4 device journey through Render → Neon → linked website plus a real Owner MFA/AAL2 admin action. Play Integrity/device attestation, independently labelled journey calibration, health checks, backups and monitoring also remain before broader rollout.


## Current deployed release evidence (2026-12-10)

| Layer | Verified state |
|---|---|
| Website | Vercel Production `READY` at commit `90316ea8`; Android download surfaces now target signed Beta 4.9 |
| Android | Signed Beta 4.9 published; versionCode 37; APK signing certificate matches Beta 4.8 |
| Backend | Render deployment `LIVE` at commit `60742ff4`; reward-ledger conflict fix, GPS ruleset v2 and authenticated safe recheck deployed |
| Neon | Telemetry chunk table and indexes applied; HMAC nonce nullable; reward-ledger conflict-target unique index verified; no duplicate ledger keys |
| Supabase | Six repository migration versions recorded; access-contract migration applied and privilege checks passed |
| Admin | One active OWNER membership in Neon; MFA/AAL2 session not yet proven |
| Real-device acceptance | Still pending a genuine Beta 4.9 retry + recheck on a physical phone, vehicle reconciliation and website link check-in |

The Supabase dashboard reports leaked-password protection disabled. Enable this Auth setting before inviting additional users. The Render service is Free-plan/single-instance and currently has no configured health-check path. The repository contains no verified production backup/restore or alerting exercise.

## Beta 4.4 compatibility

Beta 4.4 is the minimum Android version for `GPS_METRICS_RULESET_V1`. It persists `locationTimestampMs` separately from the sensor sample clock. Trips recorded by Beta 4.3 do not contain this GPS-fix timestamp and cannot be retrospectively verified for XP; update the app and record a new journey. Install over the existing app without uninstalling or clearing local storage.


## Trip verification reliability repair — 2026-12-10

- [x] Diagnosed production HTTP 500 from PostgreSQL SQLSTATE `42P10` at `write_reward_ledger`: the existing partial unique index was not inferable from the application's `ON CONFLICT (trip_id, activity_type)` statement.
- [x] Applied and verified the matching full unique index `idx_reward_trip_activity_conflict_target` in production Neon; no duplicate non-null trip/activity keys existed before applying it.
- [x] Deployed the backend fix with Beta 4.9 source. The 8 Dec journey remains locally retryable; re-sending already-stored telemetry acknowledges completion instead of replacing or duplicating the asset.
- [x] Corrected GPS sample-coverage calculation so high-rate IMU-only records do not dilute GPS-fix coverage.
- [x] Keeps the 15-second segment cutoff for reward-bearing distance/time. Gaps from 15 to 60 seconds remain diagnostic only if total GPS temporal coverage is at least 70%; gaps over 60 seconds and low aggregate coverage still block rewards.
- [x] Persists final eligibility classification, verified telemetry quality and GPS integrity flags so trip history agrees with the server decision.
- [x] Adds authenticated re-verification for older rejected trips only where no XP/reward ledger entries exist; an existing award cannot be replayed.
- [ ] Physical-device acceptance of the 8 Dec retry and 10 Dec recheck remains pending. Only real Android API/Neon results can confirm those two journeys.
