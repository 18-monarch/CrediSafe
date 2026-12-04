# Private Live Testing Plan

## Stage 1 — website account companion

1. Configure the website's Supabase project and canonical Auth redirect URLs.
2. Register and confirm a test account; verify login, logout and password recovery.
3. Add a real, user-entered vehicle record and confirm it is visible only to its owner.
4. Open the browser GPS route page on HTTPS, grant location permission and keep it visible during the preview.
5. Confirm the route summary displays only in the active page session. It must not be represented as a persisted trip, verified safety score, XP award or reward.
6. Background or hide the page and confirm recording stops and the partial route is discarded.
7. Confirm the website does not offer a PWA install prompt or offline app shell.

## Stage 2 — Android authoritative journey flow

1. Install a current signed beta build on a supported physical Android device.
2. Sign in to an Android API account and confirm backend connectivity.
3. Record a real journey with GPS and motion sensors enabled.
4. Confirm the journey is persisted locally and can sync after an interruption in network connectivity.
5. Confirm trip metadata, events and compressed telemetry reach the authenticated API.
6. Confirm the server reconstructs telemetry quality, corroborates safety events and evaluates eligibility.
7. Confirm the backend returns the authoritative status, safety score, XP and reward points.
8. Confirm only a validated result updates the Neon-backed XP/reward ledgers.
9. Repeat finalization/sync and verify that idempotency prevents duplicate awards.

## Test checklist

- Normal driving journey with good GPS and motion coverage.
- Accidental short recording / insufficient distance or duration.
- Walking and cycling sessions.
- Screen-off/background journey handling and interrupted session recovery.
- Poor GPS accuracy or insufficient telemetry coverage.
- Offline recording followed by retry and sync.
- Unknown or untrusted speed-limit context (must not create overspeed penalties).
- Invalid or suspicious telemetry integrity flags.
- Duplicate trip completion (must not double-award).
- Website signup/login/password recovery and profile/vehicle ownership.
- Browser GPS permission denial and background interruption.
- No fake account, synthetic trip, video verification, PWA prompt, website XP or web voucher behaviour.

A passenger should operate the phone during a vehicle test. The driver must not interact with the product while moving.
