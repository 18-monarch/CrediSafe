# Security and Privacy Notes

## Website security controls

The current website uses:

- Supabase cookie-based authentication for private account pages;
- server-side Supabase user verification for protected website API routes;
- Zod validation for profile and vehicle writes;
- owner scoping for profile, vehicle and trip reads;
- Supabase Row Level Security as the database access boundary;
- the Supabase publishable key in browser code, never a service-role or secret key;
- fail-closed behaviour when required Supabase configuration or authenticated account data is unavailable.

The browser GPS route preview requires explicit browser location permission and an active, visible page. A hidden/backgrounded page interrupts recording and discards the partial capture. New browser captures remain session-only and are not persisted to Supabase or sent to a legacy XP settlement function.

## Android security boundary

The Android application authenticates against its separate API. The Express/TypeScript backend verifies bearer sessions and trip ownership before accepting trip, event and telemetry operations. Compressed telemetry is checked for payload size, SHA-256 integrity, sample count and timestamp consistency before server-side evidence reconstruction.

The Android backend, not the browser or phone-side preview, confirms XP and reward points. Confirmed trip and ledger updates are committed transactionally and duplicate finalization must not issue a second award.

## Cross-platform identity

- Website identities are stored in Supabase Auth.
- Android identities are managed by the Android API and stored in Neon.
- A matching email address is not a verified account-link mechanism.
- Never expose Android ledger details through the website until explicit, verified account linking and authorization have been implemented.
- The optional operations bridge is restricted, read-only and requires its own allowlist, MFA assurance and server-only shared secret.

## Data minimization and safe operations

- Do not log passwords, refresh tokens, session cookies, private GPS tracks or raw sensor payloads.
- Do not store new browser GPS captures as verified journeys.
- Do not expose raw GPS coordinates or telemetry to ordinary website users through admin summaries.
- Keep unknown/untrusted road-speed-limit evidence from creating overspeed penalties.
- Preserve applied database migration history and user records; review forward migrations before applying them.
- Video verification and computer-vision analysis are not active product services.

## Before a wider public pilot

- Complete and publish a privacy notice, consent language, retention schedule and deletion workflow.
- Test account isolation across both independent identity systems.
- Perform physical-device telemetry validation across supported Android vendors.
- Review rate limits, operational monitoring and abuse handling on deployed services.
- Obtain an independent security review before handling partner or regulated data.
