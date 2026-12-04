# CrediSafe Web Platform v3 — Account and Evidence Companion

## Purpose and scope

The website provides the public product experience, authenticated profile and vehicle management, actual browser GPS route capture, reviewable video analysis and a restricted read-only team operations dashboard.

It does not emulate Android telematics, create synthetic journeys, generate XP previews, or pretend that website and Android identities are unified.

## iPhone experience

- Route: `/ios`; Safari users see a tailored entry link from the header.
- Route capture: `/app/trip`; records real browser GPS samples while the page remains visible.
- On visibility/background interruptions, active recording is stopped and the partial route is discarded.
- Browser GPS stores route metrics only. It does not issue a verified safety score, XP, streak, leaderboard points or reward value.
- Android remains the platform for phone-sensor evidence and server-validated driving results.
- PWA installation does not grant native-style background geolocation.

## Website data policy

- Supabase Auth is required for private account data.
- The website loads only the authenticated user's profile, vehicles, actual browser GPS route records and saved video analyses.
- Historical simulation rows are excluded from route history.
- No sample profile, demo vehicle, locally generated trip, synthetic XP balance, fake voucher or placeholder leaderboard entry is substituted when data is absent.
- If Supabase is not configured or an account cannot be loaded, the application shows an explicit unavailable state.
- Web reward redemption is unavailable. The website does not call the legacy reward-claim RPC.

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
- Website: Supabase Auth, profile/vehicle management, actual browser GPS route metrics and video evidence.
- Admin: authenticated website proxy to read-only Android aggregate data.
- Web and Android identities remain separate until explicit, verified account linking is delivered.
- Browser GPS does not produce an authoritative safety score, XP, streak or reward points.
- The website contains no presentation simulation or synthetic account progression. New browser GPS captures are not persisted until a safe route-storage contract exists.
- A unified identity, Android-backed web dashboard, cross-device history and single reward ledger remain separate integration milestones.

## Privacy and product limitations

- Browser GPS is reliable only while the page remains foregrounded.
- Installing the website as a Home Screen app does not grant native-style continuous background recording.
- Current vision observations are review evidence. Lane and signal violations require calibrated camera geometry.
- All monitoring is read-only; changing user scores requires a separate audited governance workflow.

## Remaining gates

- Vercel environment configuration, Supabase administrator approval and MFA.
- Physical-device Safari and Android QA.
- Operational logging, privacy notice, informed pilot consent and retention policy.
- Review and verify the deployed Supabase policies/migrations.
- Validate Android API, Neon ledger, device recovery and browser route behaviour in CI and on real hardware.
- Later: explicit account linking, one Android-backed read-only dashboard, unified trip history and a single reward ledger.
