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
- [ ] Website and Android repositories are on the intended main commits.
- [ ] Required tests, static checks, dependency audits and Android build pass on exact release commits.
- [ ] API contract, scoring ruleset version and Android release version are documented together.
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
- [ ] Backend validation uses stored evidence and published rules, not caller-supplied final XP.
- [ ] Invalid, incomplete, replayed, suspicious and duplicate submissions fail or enter review as designed.
- [ ] Trip completion retry is idempotent and cannot issue duplicate XP/reward-ledger entries.
- [ ] Rejected/ineligible journeys do not award progression.

### 4. Neon ledger and website synchronization
- [ ] One validated Android trip creates expected Neon trip, telemetry, XP-ledger and reward-ledger records.
- [ ] User totals and level reconcile exactly with their ledgers.
- [ ] Linked website displays same trip ID, status, score, ruleset, XP and points from the Android web API.
- [ ] Refreshing website does not create or mutate a trip or ledger.
- [ ] API outage, expired Android session and link revocation fail closed without stale/fallback data.

### 5. Supabase security and schema control
- [ ] Auth users and profiles are reconciled without deleting/recreating Auth users.
- [ ] Authenticated users cannot update XP, reward balances, level, streaks or vehicle-verification state.
- [ ] Anonymous access to application tables is revoked; RLS policies remain correctly scoped.
- [ ] Legacy Supabase trip/reward RPCs cannot mint XP or vouchers.
- [ ] Function search paths are pinned; SECURITY DEFINER functions are not exposed as public RPCs.
- [ ] Signup, profile edit and vehicle creation are retested after permission changes.
- [ ] Historical SQL migration versions are reconciled before using Supabase CLI schema deployment.

**Known baseline note (2026-12-05):** Supabase migration inventory returned no applied versions while the live database already contains the application schema. The repository contains historical migration files, and the later website-alignment migration is not reflected in live policies/privileges. Do not blindly replay historical migrations. Establish and record the live-schema baseline before enabling CLI migration automation.

### 6. Admin Control Center
- [ ] Actual Owner sign-in reaches AAL2 with MFA.
- [ ] Backend confirms that same user has an active Neon admin-membership record.
- [ ] Each role can access only its intended actions.
- [ ] Mutations require reason and operation ID, are idempotent and write immutable audit events.
- [ ] Session revocation, suspension, XP-adjustment limits, config allow-list and last-owner protection are tested.
- [ ] Legacy bridge endpoints are verified or removed; no unverified endpoint is treated as healthy.

### 7. Production operations
- [ ] Render health-check path is configured and probes application readiness.
- [ ] Cold start, database outage, API timeout and dependency failure are observable and fail safely.
- [ ] Logs never contain passwords, tokens, full GPS traces or unnecessary personal data.
- [ ] Backups and restore procedure are tested, not merely configured.
- [ ] Error-rate, latency, database saturation and deploy-failure alerts are enabled.
- [ ] Current plan limits and single-instance availability risks are understood before inviting real users.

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
- [ ] Supabase production security alignment and profile reconciliation are pending.
- [ ] Supabase historical migration baseline is unresolved.
- [ ] Real Owner MFA/admin-action acceptance is pending.
- [ ] Render health-check path and production operational alerting are pending.

**Release decision:** not yet accepted for unrestricted real-world use. Keep the current release in controlled pilot/testing until the remaining gates have evidence.
