# CrediSafe Current Implementation Summary

This file records the current product boundaries. Older feature descriptions from the original prototype are superseded by this summary and the active product contract.

## Public website

- Next.js public product experience with distinct desktop cinematic and mobile-first homepage compositions.
- The cinematic driving video is visual presentation only; it is not submitted as evidence or analyzed.
- Supabase Auth for website registration, login and account recovery.
- Authenticated website profile and user-entered vehicle management.
- Optional browser GPS route measurement while the page is visible. New route measurements remain in the current page session and do not create persisted trips.
- No local demo account, synthetic trip generation, simulated XP, fake voucher catalogue or placeholder leaderboard.
- No PWA manifest, install prompt, offline application shell or active CrediSafe service-worker caching.

## Android application and backend

- Native Kotlin application captures GPS and phone-motion evidence during a real journey.
- Android API uses Express/TypeScript and Neon PostgreSQL.
- The backend receives trips, events and compressed telemetry, reconstructs evidence, evaluates safety and finalizes confirmed XP/reward ledger entries.
- The phone may display provisional estimates; the backend alone confirms account progression.
- Confirmed ledger mutations are transactional and protected against duplicate trip finalization.

## Platform separation

- Website accounts use Supabase; Android accounts use the Android API/Neon identity.
- Identities, trip histories and reward ledgers are not unified.
- The website does not calculate XP or display unlinked Android balances.
- A future integration requires explicit, verified account linking and read-only access to the authoritative Android ledger.

## Out of scope

- Video verification, plate OCR and computer-vision analysis.
- Official vehicle-registry, FASTag, fuel or insurance partner integrations until provider access and agreements exist.
