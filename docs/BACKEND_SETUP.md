# Backend Setup and Data Boundaries

## Two separate backend systems

CrediSafe has two complementary but separate backend systems:

- **Website:** Next.js with Supabase Auth and Supabase PostgreSQL for website identity, profile and vehicle records.
- **Android:** Express/TypeScript API with Neon PostgreSQL for Android sessions, journeys, telemetry, validation, confirmed XP and reward ledgers.

The website is not the Android driving backend. Its browser GPS route preview is session-only and does not persist a new trip or update a score, XP, streak or reward.

## Website Supabase setup

1. Create or select the Supabase project used by the website.
2. Review the migrations under `supabase/migrations/` and apply the required forward migrations in order using the project's database migration process.
3. Keep historical migrations unchanged after they have been applied. The repository retains legacy migration history for audit and upgrade compatibility; the retired video-analysis migration does not mean video verification remains an active product capability.
4. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (publishable/anon key only; never a service-role secret)
   - `NEXT_PUBLIC_SITE_URL` (canonical website origin)
5. In Supabase Authentication → URL Configuration, add the canonical website callback and confirmation routes. For local work, include `http://localhost:3000/auth/callback`.
6. Start the website and verify registration, email confirmation, login, password recovery, profile reads and vehicle reads.

The current website must fail closed when Supabase is missing or a user cannot be authenticated. Do not restore local demo users, fake vehicle records or a browser LocalStorage data backend.

## Website data restrictions

- Profile and vehicle records are loaded for the signed-in Supabase user.
- Browser GPS is measured in the foreground and kept in the current page session only.
- New browser GPS route captures are not persisted or submitted to the legacy trip-settlement RPC.
- Website XP and reward writes are disabled. Do not call legacy XP/reward RPCs from new web features.
- The website does not read Android balances because there is no verified account-link mapping.

A GitHub merge does not apply SQL to a deployed Supabase project. Review and apply any required migration explicitly, and retain existing database rows and applied migration history.

## Android backend setup

The authoritative Android backend has its own setup guide, environment template, API contract and database migrations in the Android repository:

- [Android backend README](https://github.com/18-monarch/CrediSafeAndroid/blob/main/backend/README.md)
- [Android API contract](https://github.com/18-monarch/CrediSafeAndroid/blob/main/backend/API_CONTRACT.md)

It requires a Neon-compatible PostgreSQL connection and a strong server-only JWT secret. Its server performs trip validation and writes the authoritative XP/reward ledger. Do not point the website's Supabase identity directly at Android tables or infer account equivalence from matching email addresses.
