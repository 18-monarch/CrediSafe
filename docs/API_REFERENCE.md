# Website API Reference

This document covers the current Next.js website endpoints. They use the signed-in Supabase session; they are not the Android driving API.

## Account snapshot

### `GET /api/mvp`

Requires an authenticated Supabase user. Returns that user's website profile, vehicles and eligible historical GPS-mode trip rows. Legacy simulation rows are excluded. This read endpoint does not create journeys and does not connect to the Android/Neon ledger.

## Profile and vehicles

### `PATCH /api/profile`

Updates the authenticated user's website profile fields:

```json
{
  "fullName": "Driver Name",
  "city": "Vadodara"
}
```

### `POST /api/vehicles`

Adds a user-entered vehicle record for the authenticated user:

```json
{
  "registrationNumber": "GJ00XX0000",
  "makeModel": "Vehicle make and model",
  "vehicleType": "car",
  "isPrimary": true
}
```

Accepted vehicle types are `car`, `bike`, `scooter` and `other`. The record is user-entered and is not official ownership or registration verification.

## Health

### `GET /api/health`

Returns low-detail website health and whether Supabase configuration is present.

### `GET /api/health/auth`

Checks Supabase Auth provider connectivity and selected public sign-up settings. It does not authenticate a real user or guarantee email delivery.

## Disabled website reward mutation

### `POST /api/rewards/{id}/claim`

Returns HTTP 410. Website reward issuance is unavailable while website and Android identities/ledgers remain separate. This route must not call the legacy Supabase reward-claim function.

## Not available on the website

The following legacy endpoints are not part of the current application:

- `POST /api/trips/simulate`
- `POST /api/trips/complete`
- `GET /api/vision/status`
- `POST /api/vision/analyze`
- Python video-analysis endpoints

Browser GPS route measurements are foreground-only and session-only. They are not submitted to an XP-settlement API and do not generate verified safety scores, XP or rewards.

## Android API

For authenticated trip/event/telemetry upload, road context, live telemetry and server-authoritative trip completion, use the separate [Android API contract](https://github.com/18-monarch/CrediSafeAndroid/blob/main/backend/API_CONTRACT.md).
