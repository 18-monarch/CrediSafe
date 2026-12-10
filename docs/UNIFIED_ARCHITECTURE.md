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

The API stores a unique mapping from Supabase subject UUID to Android user UUID. After one-time explicit linking, each website-to-Android request is signed by the Next.js server with a short-lived HMAC proof and resolved against that durable Neon mapping. No Android access token, refresh token or browser cookie is needed for later website requests; the temporary Android login session used for initial linking is revoked after success.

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
                                Durable Neon account mapping + HMAC proof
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

## Third surface: Admin Control Plane

The Operations Center at `/admin` is the restricted platform-control surface. Team onboarding and authenticator verification live at `/team/security`. This is not a second driver app and it does not maintain a separate operational database.

### Admin identity and authorization

- Team members authenticate with the website's Supabase Auth identity. This identity is intentionally separate from a driver's Android account identity.
- Production admin access requires Supabase MFA at assurance level AAL2 (`CREDISAFE_ADMIN_REQUIRE_MFA=true`).
- The Next.js server signs a short-lived HMAC assertion for each admin API request. The assertion binds the HTTP method, exact path/query, timestamp, Supabase subject UUID, bootstrap flag, request ID and request-body hash.
- Render's Android API verifies the assertion and checks the subject's active role in Neon `admin_members` on every operation. The browser cannot choose its own role, backend origin or signing secret.
- Initial Owner bootstrap is an allowlisted, serialized one-time operation. Once the initial active Owner exists, ordinary access comes from the database membership and the bootstrap path remains closed.
- Roles are `OWNER`, `ADMIN`, `SUPPORT`, `ANALYST` and `AUDITOR`; backend authorization, not hidden UI controls, is the enforcement boundary.

### Shared operational data and permitted actions

The Admin Control Plane uses the same Android API and canonical Neon database as the driver application and website account bridge. It reads operational data such as user status, validated trips, telemetry/sync diagnostics, XP ledger entries, release metadata and service health. It does not create an alternative trip, XP or reward source of truth.

Privileged actions are deliberately narrow:
- Owner/Admin can suspend or restore driver accounts; suspension revokes refresh sessions and increments the account session version.
- Owner/Admin/Support can revoke a driver's active sessions.
- Only Owner can issue bounded, reasoned XP adjustments.
- Owner/Admin can update a small allowlist of typed remote-configuration keys.
- Only Owner can manage team roles and membership.
- Audit history records the actor, action, target, reason, request ID and metadata. The database blocks updates and deletes to the audit log.

Mutations require a reason and idempotency/operation ID. Admin access is independent of website-to-driver account linking: a linked driver account does not become a team member, and an admin's Supabase identity is not automatically mapped to a driver account.

### Three-surface data flow

```text
Android driver app ── GPS + motion evidence ──> Render CrediSafe API ──> Neon
                                                     │
                                                     ├─ validates trip evidence
                                                     ├─ commits trip decision
                                                     └─ writes XP + reward ledgers once
                                                     │
Website browser ── Supabase sign-in ──> Next.js server
                                             │
                                explicit account-link consent
                                HttpOnly Android session + HMAC proof
                                             │
                                             └────────> Render API /v1/web/*
                                                            │
                                                            └─ verified profile, vehicles,
                                                               trips and progress snapshot

Admin browser ── Supabase sign-in + MFA (AAL2) ──> Next.js server
                                                         │
                                               short-lived HMAC assertion
                                                         │
                                                         └─> Render API /v1/internal/admin/*
                                                                    │
                                                                    ├─ Neon admin_members
                                                                    ├─ canonical driver/trip/XP data
                                                                    └─ admin_config + immutable audit log
```

### Secrets and boundaries

- `CREDISAFE_WEB_LINK_SECRET` protects website-to-driver account-link assertions.
- `CREDISAFE_ADMIN_BRIDGE_SECRET` protects website-to-Render admin assertions. It is a different server-only secret.
- Neither secret may use a `NEXT_PUBLIC_` name or be sent to browser code.
- Driver sessions, website sessions and admin assertions have separate responsibilities. Do not treat an email match, website account link or possession of an Android token as admin authorization.
- Admin views are no-store and role-redacted. Auditor/Analyst access does not reveal direct driver identifiers; Support sees masked email addresses.

### Operational readiness boundaries

The Control Plane is integrated with production infrastructure, but its live admin workflow still requires a real approved team account with MFA to exercise in-browser. Administrative summaries will reflect actual Neon data; empty trip/telemetry/XP/reward tables are not synthetic proof of live driving. A real Android trip, server validation, website verification and an admin review must be exercised together before opening the pilot to general users.

