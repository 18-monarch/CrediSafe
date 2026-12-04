# CrediSafe Platform Architecture

CrediSafe currently has two complementary clients with separate identity and data systems. The Android API + Neon database is authoritative for driving telemetry and confirmed progression. The website is an account companion, not a second implementation of the Android scoring backend.

## Android application and authoritative backend

The native Android app is built with Kotlin. During an active journey it records GNSS/GPS, accelerometer, gyroscope/orientation and activity-recognition evidence. It persists journeys locally so sync can resume after a connectivity interruption.

The Android API is an Express/TypeScript service backed by Neon PostgreSQL. Its main responsibilities are:

- authenticate Android accounts and issue/refresh device-bound sessions;
- accept trip, driving-event and compressed telemetry uploads;
- match road segments through the Valhalla / OpenStreetMap road-context service;
- reconstruct telemetry quality and corroborate safety events from persisted samples;
- finalize each trip and write confirmed XP/reward ledgers transactionally and idempotently;
- return the authoritative result to the Android app.

```text
Android app
  ├─ native GPS + motion + activity evidence
  ├─ local journey persistence and provisional UI
  └─ authenticated sync
       ↓
CrediSafe API (Express / TypeScript)
  ├─ auth and ownership checks
  ├─ trip + event + telemetry ingestion
  ├─ Valhalla / OSM road context
  ├─ telemetry reconstruction and safety corroboration
  └─ final XP decision + ledger transaction
       ↓
Neon PostgreSQL
```

The Android phone may show a provisional estimate. It cannot confirm account XP or reward points. The backend validates stored evidence, calculates the final safety result, applies award caps, and commits the result and ledgers in one transaction. Duplicate trip finalization does not issue a second award.

## Website and Supabase

The Next.js website has a separate Supabase identity and data system. It provides:

- public product information;
- Supabase Auth registration, login and account recovery;
- authenticated profile and user-entered vehicle management;
- optional browser GPS route measurement while the route page remains visible;
- a restricted, read-only team operations view when its separately configured bridge is available.

Browser GPS data is measured in the current page session only. It is not persisted as a new trip by this build, does not capture Android motion evidence, and cannot produce an authoritative safety score, XP, level, streak or reward points. The website does not read the Android user's ledger because the two identities are not linked.

```text
Browser
  └─ Next.js website
       ├─ Supabase Auth
       ├─ Supabase profile + vehicle records
       └─ in-session browser GPS route preview
          (no Android ledger writes)

Optional read-only team view:
Supabase-authenticated admin → Next.js proxy → Android API bridge → aggregate Neon metrics
```

## Product-rule alignment

The Android phone-side provisional XP calculator (`XpEngine.kt`) and Android backend award service (`xpEngineService.ts`) independently implement `XP_RULESET_V1` with matching award parameters. They are not a shared code module. This duplicated implementation must remain covered by parity tests.

The server is still authoritative: it reconstructs evidence and applies stronger telemetry requirements before confirming XP. Website route measurements do not use this XP ruleset.

## Identity and data boundaries

- Android authentication IDs belong to the Android API / Neon system.
- Website authentication IDs belong to Supabase.
- Matching email addresses do not prove account ownership and must not be used to merge records.
- No cross-platform trip history, XP balance, reward balance or leaderboard is implied.
- A future connection requires explicit verified account linking and a single server-authoritative ledger.

## Out of scope

Video verification, plate OCR and computer-vision analysis are not part of the current product. The cinematic driving footage used on the homepage is a visual presentation asset only; it is not uploaded, analyzed or used to make driver decisions.

CrediSafe remains a pilot system. Road-context coverage and the driving model require continued real-world validation and are not certified legal, insurance or crash-risk assessments.
