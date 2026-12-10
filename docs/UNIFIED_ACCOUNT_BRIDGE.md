# Unified CrediSafe account bridge — rollout contract

## Status and scope

This release introduces an explicit account-link transition between the existing website identity and the canonical Android account. It does not yet replace both authentication providers with one identity provider.

- Website sign-in remains Supabase Auth.
- Android sign-in remains the CrediSafe API's email/password and device-bound session system.
- Android API + Neon remains authoritative for Android account identity, vehicles after linking, server-validated trips, XP and reward points.
- A verified mapping connects one Supabase user UUID to exactly one Android user UUID.
- The user must authenticate both accounts and explicitly approve the import. Matching email addresses never merge accounts.

## Source-of-truth contract

| Data | Before linking | After linking |
|---|---|---|
| Website sign-in | Supabase Auth | Supabase Auth (transitional) |
| Canonical linked account ID | Separate Android and Supabase IDs | Android `users.id` |
| Profile | Supabase `profiles` | Android `users`; import fills only blank Android name/city |
| Website vehicles | Supabase `vehicles` | Additive import into Android `vehicles`; `UNVERIFIED` |
| Android vehicles | Android / Neon | Android / Neon |
| Verified trips | Android / Neon only | Android / Neon only |
| XP and reward ledgers | Android / Neon only | Android / Neon only |
| Browser GPS preview | In-memory page session | In-memory page session; never a verified trip |

No trip, telemetry sample, XP award or reward-ledger entry is copied during account linking. No source Supabase row is deleted. Existing Android profile values are preserved. Imported vehicles use a stable Supabase vehicle UUID as `external_vehicle_id`; a unique index makes retries idempotent. Vehicles are not merged merely because their registration strings look similar.

## Secure account linking

1. A user signs in to the website using the existing Supabase Auth flow.
2. The user opens **Account connection** and enters the credentials for the Android account they control.
3. A deliberate consent checkbox authorizes the profile/vehicle import.
4. The Next.js server authenticates to the Android API via `POST /v1/auth/session`. Passwords are not stored in the website database, browser storage or logs.
5. The website server signs the import payload with HMAC-SHA256 over method, path, Supabase subject, timestamp, one-time nonce and SHA-256 body digest.
6. The Android API independently verifies the Android access token, signature, time window, nonce, uniqueness and account-link constraints inside a transaction.
7. The Android API returns a successful link only after the durable Neon mapping and profile/vehicle import are committed.
8. The website immediately revokes the temporary Android device-bound session used for the one-time authentication. It does not retain Android access tokens, refresh tokens or a browser cookie.
9. Every later website-to-Android call is independently signed with a short-lived HMAC proof. The API resolves the Android user ID from the active Supabase-subject mapping in Neon and checks a one-time nonce. The browser never receives Android credentials, and a new browser/device can use the same saved account link.

The link flow does not silently create a new Android account when an email is mistyped. Creating a new Android account requires an explicitly provided display name. Guest-only Android accounts may need to be upgraded on their original Android installation before they can be linked.

## Website API behaviour

- `GET /api/mvp`: linked accounts read their snapshot from `GET /v1/web/me`. Only trips with backend status `VALIDATED` are returned. If the linked Android API is unavailable, the website shows an unavailable state and does not fall back to stale Supabase data as verified progress.
- `PATCH /api/profile`: updates the canonical Android profile after linking; otherwise it updates the existing Supabase profile.
- `POST /api/vehicles`: creates a vehicle in Android after linking; otherwise it keeps the existing Supabase vehicle path.
- Website sign-out ends only the Supabase browser session. The encrypted HttpOnly Android bridge cookie is retained, and its Android device session is refreshed server-side as needed; a normal visit does not require the user to link again.
- `DELETE /api/account/link` is a separate session-revocation endpoint and must not be called as part of ordinary website sign-out.

The website never writes XP or reward points. It can display authoritative XP and reward-point totals but cannot redeem partners or mint balances. The public leaderboard remains unavailable until a separate privacy-reviewed feed is implemented.

## Android API endpoints

All `/v1/web/*` account-data endpoints require a signed website-server assertion. Only initial `POST /v1/web/link` also requires the temporary Android bearer token:

- `POST /v1/web/link`: explicit one-time account mapping and additive profile/vehicle import.
- `GET /v1/web/status`: HMAC-authenticated read of whether the website subject already has an active mapping; works before linking and after sign-in on another browser.
- `DELETE /v1/web/link`: explicitly revoke the durable mapping; normal sign-out never calls it.
- `GET /v1/web/me`: linked profile, vehicles, validated trips, verified progress and bounded ledger summaries.
- `PATCH /v1/web/profile`: edit linked profile fields.
- `POST /v1/web/vehicles`: add linked vehicle details.

The API returns only aggregate progress and trip summaries. It does not return raw telemetry, GPS point sequences or unrelated users' information.

## Required configuration

### Render / Android API

Set `CREDISAFE_WEB_LINK_SECRET` to a cryptographically random value with at least 32 characters. Use exactly the same value on Vercel. Never commit or send this secret to the browser.

The API also requires its existing `DATABASE_URL`, `JWT_SECRET` and production environment configuration.

### Vercel / website

Set the following as server-only environment variables:

- `CREDISAFE_API_URL=https://credisafeandroid.onrender.com`
- `CREDISAFE_WEB_LINK_SECRET` — exactly the same value configured on Render.

Keep the existing `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for transitional website sign-in. Do not prefix the bridge secret or Android tokens with `NEXT_PUBLIC_`.

Redeploy the website after changing environment variables.

## Database rollout

The new Neon migration is:

`backend/migrations/20261205000000_web_platform_bridge.sql`

It is additive. Before applying it to production:

1. Take and verify a Neon backup / restore point.
2. Confirm all previous migrations are applied.
3. Apply this migration once through the approved database migration path.
4. Verify `web_account_links`, `web_link_nonces`, the new vehicle columns and unique `external_vehicle_id` index.
5. Verify existing `users`, `vehicles`, `trips`, `telemetry_assets`, `xp_ledger` and `reward_ledger` row counts and totals are unchanged.

Do not delete Supabase tables, disable Supabase Auth or alter old migrations in this rollout. Supabase is retained as the website's existing sign-in provider and as a preserved source for unlinked website records.

## Acceptance matrix

- Existing Android email/password account links successfully to the signed-in Supabase website account.
- Wrong password fails and creates no account mapping.
- Unknown email does not create an Android account unless the user explicitly supplies a display name.
- The same Supabase account cannot link to a different Android user while active.
- The same Android account cannot be linked to a second active Supabase subject.
- Invalid, stale, tampered and replayed HMAC proofs are rejected.
- A different Supabase subject cannot read or write through another subject's HMAC mapping.
- Website sign-out/sign-in preserves the durable mapping and does not ask for Android credentials again.
- A new browser can read the mapping after website sign-in without importing Android tokens or copying a cookie.
- Explicit Disconnect revokes the mapping; a subsequent connection requires fresh Android authentication.
- Repeating a vehicle import does not create duplicates.
- Existing Android profile values are preserved; blank fields can be filled from the website profile.
- Website-imported vehicles remain `UNVERIFIED`.
- Only `VALIDATED` trips appear; interrupted, rejected, pending and discarded trips do not.
- Website XP/reward totals match the canonical Android ledger before and after link; linking creates no ledger rows.
- Linked API outage produces an explicit unavailable state, not a Supabase fallback presented as verified data.
- The temporary Android session used during initial account linking is revoked after the mapping is committed.
- Beta installs over the preceding signed beta without uninstalling or clearing storage.

## Rollback

The migration is additive and should not be reversed by deleting mapping tables during an incident. To pause the feature, disable the bridge secret on the website and/or API and redeploy. The website's existing Supabase-only flow remains available for unlinked users. Android trip ingestion and the XP/reward engine are independent of this integration.

A support-assisted unlink/relink is an audited operational action. Do not remove a mapping merely to resolve a sign-in problem.

## What this is not

This is not yet a full single-identity-provider or password-migration project. Supabase Auth remains the website login while the user securely links their Android account once. A true SSO cutover requires a separately planned identity provider, email verification, password recovery, legacy account reconciliation and recovery/support procedures.

No official vehicle ownership verification, fuel/FASTag/insurance partner redemption or insurance-certified safety assessment is implied.
