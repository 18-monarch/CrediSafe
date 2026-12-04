# Legacy Prototype Audit and Current Scope

This document preserves the reasons the earlier standalone video/FASTag prototype was retired. It does not describe the current production architecture.

## Legacy project inspected

The earlier standalone prototype contained:

- Flask upload API and static HTML UI;
- OpenCV video sampling and Tesseract OCR;
- SQLite plate totals/history;
- a bundled model file;
- client-side balances, leaderboard and reward interactions.

## Problems identified

1. **Random safety claims** — after reading a plate, the prototype randomly selected signal compliance, speed limit, no-phone, seatbelt and lane-discipline entries.
2. **Random rewards** — points were credited for those unverified events.
3. **Unused model file** — the bundled model was not loaded by the app.
4. **Hard-coded local API URL** — the HTML only called `127.0.0.1:5000`.
5. **No account or trip ownership** — SQLite points were associated only with plate strings.
6. **No GPS/video relationship** — footage could not be tied to a verified CrediSafe trip.
7. **No authentication or API protection** — callers could upload and credit points.
8. **Client-only redemption** — reward redemption changed only an in-memory JavaScript value.

## Current product decision

Video verification, plate OCR and computer-vision analysis are outside the current CrediSafe scope. The retired website feature, APIs, UI and standalone Python prototype have been removed from the active application. Historical database migrations and records are retained for audit and are not queried as current product features.

The homepage still uses cinematic driving footage as a visual design asset. That footage is not user evidence, is not analyzed, and cannot affect driver scores or rewards.

## Current system ownership

- **Android app:** native journey capture and local journey persistence.
- **Android API + Neon:** telemetry validation, safety-event corroboration, confirmed XP and reward ledger.
- **Website + Supabase:** website authentication, profile and vehicle details.
- **Browser GPS:** session-only route measurement; no server persistence or account progression.
- **Official provider integrations:** vehicle registry, FASTag, fuel and insurance integrations are unavailable until the required provider access and agreements exist.

## Safe product statement

CrediSafe records native Android journey telemetry and evaluates it on its backend before confirming driving progress. Its separate website companion manages account details and offers a temporary browser GPS route preview. It does not currently perform video verification or provide official vehicle/FASTag partner verification.
