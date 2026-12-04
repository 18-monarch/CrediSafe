# Validation and Release Gates

This document describes the checks required for the current split-platform CrediSafe build. It is a release checklist, not a claim that production services or physical-device behaviour have been verified by a documentation edit.

## Website checks

Run from the website repository root:

```powershell
npm ci
npm test
npm run typecheck
npm run build
```

Verify:

- Supabase Auth registration, confirmation, login, logout and recovery.
- Profile and vehicle records are scoped to the authenticated account.
- Missing Supabase configuration fails closed with a clear unavailable state.
- Browser GPS requires permission and a visible/foreground page.
- Browser GPS preview is session-only and does not persist a trip, score, XP or reward.
- No simulation content, fake reward entries, PWA manifest, install prompt or active CrediSafe service-worker cache remains.
- Homepage desktop and mobile copy accurately describes the product scope.

## Android and backend checks

Run the Android app and backend checks using the scripts and toolchain documented in the Android repository. The backend must pass its TypeScript/unit checks; the Android app must pass its unit tests and debug build.

Verify on a physical device:

- native GPS and motion capture;
- interrupted journey handling and local persistence;
- offline queueing and retry;
- authenticated trip/event/telemetry upload;
- server telemetry reconstruction and evidence corroboration;
- server-authoritative eligibility and XP calculation;
- transactional XP/reward ledger idempotency;
- ownership isolation between Android accounts;
- safe behaviour when road context or speed-limit evidence is unknown.

## Cross-platform checks

- Website Supabase IDs and Android/Neon IDs remain separate.
- Do not treat matching email addresses as proof of account linking.
- Website account/profile information must not imply that Android XP/reward balances are linked.
- The website does not call Android ledger mutations or calculate its own XP.
- Homepage cinematic footage remains a visual asset only and is not a verification feature.

## Release evidence

Record the exact commit, CI run, deployed website URL/status, Android API health response, applied database migration versions and physical-device test results for each release. Do not treat a successful GitHub merge as proof that Vercel, Render, Supabase or Neon are live and aligned.
