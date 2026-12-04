# CrediSafe Web Platform — Account Companion

## Purpose and scope

The website provides the public product experience, authenticated profile and vehicle management, an optional in-session browser GPS route preview, and a restricted read-only team operations dashboard.

It does not emulate Android telematics, create synthetic journeys, generate XP previews, issue rewards, or pretend that website and Android identities are unified.

## Browser experience

- Route: `/ios` explains the browser companion experience for iPhone users; it is not a native iOS app.
- Route capture: `/app/trip` measures actual browser GPS samples while the page remains visible.
- When the page is backgrounded or hidden, recording stops and the partial route is discarded.
- The captured summary exists in the current page session only. It is not persisted as a new trip or added to server trip history.
- Browser GPS does not produce a verified safety score, XP, streak, leaderboard points or reward value.
- Android remains the platform for native motion evidence and server-validated driving results.

## Website data policy

- Supabase Auth is required for private account data.
- The website loads the authenticated user's own profile and vehicle records.
- No sample profile, demo vehicle, locally generated trip, synthetic XP balance, fake voucher or placeholder leaderboard entry is substituted when data is absent.
- If Supabase is not configured or an account cannot be loaded, the application shows an explicit unavailable state.
- Web reward redemption is unavailable. The website does not call the legacy reward-claim RPC.
- Browser GPS previews are not sent to the legacy XP-coupled trip RPC and are not persisted by the current build.

## Secure admin architecture

`/admin` (private) -> Supabase Auth `getUser()` -> exact UUID allowlist ->
Supabase MFA AAL2 -> same-origin `/api/admin/overview` ->
fixed-origin server-side Render request with confidential bridge secret ->
Render `/v1/internal/overview` -> aggregated read-only Neon data.

The bridge must not return raw GPS samples, emails, phone numbers, device IDs or private road history to unauthorized users. All responses are private and non-cacheable.

### Setup required before team access

1. Ensure the website has working Supabase authentication.
2. In Supabase Dashboard > Authentication, find the confirmed Supabase Auth UUIDs of approved administrators.
3. Set `CREDISAFE_ADMIN_USER_IDS` on Vercel to the exact authorized UUIDs. Empty/unset means nobody has admin access.
4. Set `CREDISAFE_ADMIN_REQUIRE_MFA=true` on Vercel. Approved administrators enroll and verify TOTP MFA at `/team/security`; `/admin` requires AAL2.
5. Generate one cryptographically random secret of at least 32 bytes and configure the identical `CREDISAFE_ADMIN_BRIDGE_SECRET` value in Render and Vercel as server-only environment variables. Never prefix it with `NEXT_PUBLIC_`.
6. Review PRs and CI before merging. Deploy the Render bridge before the Vercel website and test an approved and unapproved account.
7. Review and apply required Supabase migrations in order only after database review. A GitHub merge does not apply SQL to the deployed Supabase project.
8. If an integration is not configured, show an explicit unavailable state; never substitute fake metrics.

### Production verification

- Unauthenticated `GET /api/admin/overview` returns 401.
- Authenticated users outside the UUID allowlist return 403.
- Approved administrators without MFA AAL2 return 403.
- Missing bridge configuration returns an explicit unavailable response.
- Matching server-only bridge configuration returns real Android aggregate metrics.
- No GPS coordinates or driver email appear in unauthorized page HTML, API responses or logs.
- Verify aggregate parity against Neon with an authorized database operator.
- Test Safari permission denial, phone lock, tab backgrounding, intermittent connectivity and session recovery.

## Data-source separation

- Android: Render + Neon custom auth, native sensor Rules Engine and authoritative XP/reward ledger.
- Website: Supabase Auth, profile/vehicle management and in-session browser GPS route preview.
- Admin: authenticated website proxy to read-only Android aggregate data.
- Web and Android identities remain separate until explicit, verified account linking is delivered.
- Browser GPS does not produce an authoritative safety score, XP, streak or reward points.
- New browser GPS captures are not persisted until a safe route-storage contract exists.
- A unified identity, Android-backed web dashboard, cross-device history and a single reward ledger remain separate integration milestones.

## Privacy and product limitations

- Browser GPS is reliable only while the page remains foregrounded.
- The website is a normal browser experience. It does not provide PWA installation, offline app-shell caching or native-style background recording.
- Video verification and computer-vision analysis are outside the current product scope.
- All monitoring is read-only; changing user scores requires a separate audited governance workflow.

## Remaining gates

- Vercel environment configuration, Supabase administrator approval and MFA.
- Physical-device Safari and Android QA.
- Operational logging, privacy notice, informed pilot consent and retention policy.
- Review and verify the deployed Supabase policies/migrations.
- Validate Android API, Neon ledger, device recovery and browser route behaviour in CI and on real hardware.
- Later: explicit account linking, one Android-backed read-only dashboard, unified trip history and a single reward ledger.
