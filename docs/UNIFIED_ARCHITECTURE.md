# CrediSafe Platform Architecture

CrediSafe is one product with two complementary clients. Android and website keep separate presentation responsibilities, while an explicit account-link bridge lets the website read the canonical Android account after both accounts are independently authenticated.

## Canonical authority

The Android API + Neon database is the source of truth for:
- Android account UUIDs and device-bound sessions;
- native trip records and uploaded GPS/motion evidence;
- road context and server-corroborated safety decisions;
- validated journey status;
- confirmed XP, reward points and immutable award ledgers.

The phone can show provisional feedback. The backend reconstructs evidence, validates the journey and commits the result and ledgers transactionally. Only server status `VALIDATED` is eligible to appear in the website's verified journey list.

## Two clients

### Android

The native Android app records GPS, accelerometer, gyroscope/orientation and activity-recognition evidence. It persists journeys locally, syncs authenticated telemetry and receives the authoritative final decision. It remains the driving and evidence-capture client.

### Website

The Next.js website remains an account companion for profile, vehicle details, verified history, progress and analytics. Browser GPS is a session-only preview. It does not capture Android motion evidence and cannot create verified trips, XP, reward points or leaderboard updates.

## Identity bridge

Website sign-in currently remains on Supabase Auth, while Android sign-in remains on the Android API. The user explicitly links these two identities by authenticating the Android account from the signed-in website and consenting to import website profile/vehicle details.

The API stores a unique mapping from Supabase subject UUID to Android user UUID. Every subsequent website-to-Android API call is made by the Next.js server using a device-bound Android session in a Secure, HttpOnly cookie and a signed short-lived request proof. The browser never receives Android access or refresh tokens.

- Matching emails never merge accounts.
- Existing Android profile fields are preserved; blank fields may be filled from website data.
- Website-imported vehicle records are marked `UNVERIFIED` and use a stable external identifier.
- Existing Supabase rows are retained; they are not deleted after import.
- Trips, telemetry, XP and reward ledgers are never copied, re-awarded or modified by the linking process.
- API outage on a linked account fails closed; the website does not label old Supabase data as verified Android progress.

For the exact schema, endpoints, environment configuration, rollout and rollback, see [UNIFIED_ACCOUNT_BRIDGE.md](UNIFIED_ACCOUNT_BRIDGE.md).

## End-to-end data flow

```text
Android app ── GPS + motion evidence ──> CrediSafe API ──> Neon
                                              │
                                              ├─ validates trip evidence
                                              ├─ writes VALIDATED / REJECTED decision
                                              └─ writes XP + reward ledgers once
                                              │
Website browser ── Supabase sign-in ──> Next.js server
                                              │
                                HttpOnly Android session + HMAC proof
                                              │
                                              └────────> CrediSafe API /v1/web/*
                                                           │
                                                           └─ read-only verified snapshot
```

The website proxies linked profile and vehicle edits through the Android API, but it never writes the XP or reward ledger.

## Deliberate limitations

- Full single-identity-provider SSO/password migration is not part of this transition release.
- Public leaderboard data remains disconnected until a privacy-reviewed feed is implemented.
- No official vehicle ownership or registration integration exists.
- No fuel, FASTag, insurance or partner voucher redemption exists without signed partner integrations.
- Video verification, plate OCR and computer vision remain outside product scope.
- The safety model remains a versioned pilot, not an insurance-certified or legally authoritative risk score.
