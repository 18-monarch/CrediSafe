# Deployment Notes

## Website

The Next.js website is deployed independently from the Android API. Deploy the website repository to its configured Vercel project and set the Supabase values from `.env.example` in the correct Vercel environments:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SITE_URL`

The optional team operations view additionally requires the allowlist, MFA requirement and matching server-only `CREDISAFE_ADMIN_BRIDGE_SECRET` values described in `docs/WEB_PLATFORM_V3.md`. Never expose server secrets with a `NEXT_PUBLIC_` prefix.

The website has no PWA manifest, install prompt, offline application cache or active service-worker registration. A small one-time legacy cleanup unregisters the previous CrediSafe service worker and removes its old cache on the next visit. The remaining `public/sw.js` is only a decommission script so previously registered browsers can retire the old worker; it has no fetch/cache handler.

## Android API

The authoritative Android API is a separate Express/TypeScript service deployed independently (currently configured for Render) and backed by Neon PostgreSQL. Its environment and migration instructions live in the Android repository:

- [Android backend README](https://github.com/18-monarch/CrediSafeAndroid/blob/main/backend/README.md)
- [Android API contract](https://github.com/18-monarch/CrediSafeAndroid/blob/main/backend/API_CONTRACT.md)

The API owns Android authentication, trip and telemetry ingestion, server-side safety validation, confirmed XP and reward ledgers. Deploying the website does not deploy the Android backend and does not unify the two account systems.

## Release checks

1. Run the website tests, TypeScript check and production build.
2. Verify Supabase Auth redirect URLs match the deployed website origin.
3. Verify the website shows explicit unavailable states when Supabase is not configured.
4. Verify there are no PWA prompts, manifest links or active CrediSafe service-worker registrations.
5. Verify Android API health and database connectivity separately.
6. Test an Android journey through upload, server validation and one-time ledger finalization on a physical device.
7. Confirm the Android and website identities remain separate until explicit account linking is delivered.

A GitHub merge or green CI run is not proof that Vercel, Render, Supabase or Neon have all deployed/applied their respective changes.
