# Website and account bridge API reference

Website endpoints use the authenticated Supabase session. For linked accounts, Next.js makes signed server-to-server requests to the Android API. Browser code never receives the Android bearer token.

## Website API

### `GET /api/mvp`

Requires Supabase authentication. For a linked account it reads the profile, vehicles, verified progress and `VALIDATED` trip summaries from the Android API. For an unlinked account it reads only that user's existing Supabase profile and vehicle data plus historical browser GPS-only records. If the linked Android API is unavailable, the route fails closed rather than falling back to stale website data as verified progress.

### `POST /api/account/link`

Requires a signed-in Supabase user and same-origin request. The body contains Android account credentials and an optional display name for explicitly creating a new Android account. The user must first accept the link/import consent in the website UI. The Next.js server authenticates to Android, signs the account-link import proof and stores Android session tokens in an HttpOnly server cookie. The user's Android password is not persisted or logged.

### `DELETE /api/account/link`

Same-origin sign-out helper. Revokes the linked Android device refresh session where possible and clears the HttpOnly token cookie.

### `PATCH /api/profile`

Updates the website Supabase profile before linking. After linking, the update is sent to the Android API and changes the canonical Android profile.

### `POST /api/vehicles`

Adds user-entered vehicle details to Supabase before linking. After linking, it creates the vehicle in Android/Neon. Vehicle details are not official ownership verification.

## Android website bridge API

All paths below are under `/v1/web`. They require:
1. a valid Android access JWT;
2. a signed website-server HMAC assertion bound to method, exact request path, Supabase subject, timestamp, nonce and body digest;
3. an active database mapping from that Supabase subject to the authenticated Android user;
4. a fresh nonce that has not previously been used.

### `POST /v1/web/link`

Creates the explicit one-to-one account mapping and imports website profile/vehicle metadata. Profile fields only fill blank Android values. Vehicle rows use the Supabase vehicle UUID as a stable external ID and remain `UNVERIFIED`. Replays and cross-account conflicts are rejected.

### `GET /v1/web/me`

Returns only the linked account's:
- profile name/city;
- vehicle metadata and verification state;
- server-validated trip summaries (`status = VALIDATED`);
- aggregate verified distance/trip count;
- authoritative XP/reward totals and bounded ledger summaries.

It does not return email, raw GPS points, telemetry payloads or other users' data.

### `PATCH /v1/web/profile`

Updates linked Android name/city fields.

### `POST /v1/web/vehicles`

Creates user-entered vehicle data as `UNVERIFIED`.

## Configuration

Render and Vercel must share the same random 32+ character server-only `CREDISAFE_WEB_LINK_SECRET`. Vercel also sets `CREDISAFE_API_URL`. Existing Supabase URL and publishable key remain for transitional website sign-in. See [the account-bridge rollout contract](UNIFIED_ACCOUNT_BRIDGE.md).

## Disabled website mutations and unavailable features

- Website reward redemption remains unavailable; the website does not issue voucher claims.
- The public leaderboard is not connected to this release.
- Browser GPS previews remain session-only and never call an XP-settlement endpoint.
- Legacy simulation/video-analysis endpoints are not part of the active website.

The separate Android trip/event/telemetry API is documented in the [Android API contract](https://github.com/18-monarch/CrediSafeAndroid/blob/main/backend/API_CONTRACT.md).
