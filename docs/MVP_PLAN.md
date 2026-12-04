# CrediSafe Product Plan

## Product objective

Operate a trustworthy road-safety product in which real driving evidence—not sample data or scripted journeys—determines confirmed progress.

## Current product boundaries

### Android application

- Native GPS and motion-sensor journey capture.
- Local-first trip storage and interrupted-journey recovery.
- Server upload and evidence validation.
- Authoritative trip decisions and XP/reward ledgers.
- Verified progress shown only after server confirmation.

### Website companion

- Authenticated Supabase profile and vehicle records.
- In-session browser GPS route measurement only; it is not persisted to account history.
- Video upload, registration-plate analysis and reviewable observations.
- No website XP calculation, streak progression, reward issuance or leaderboard ranking.
- No local sample account or fallback demo dataset.

## Required before cross-platform progress appears on the website

1. A formal account-linking flow between Supabase identity and Android/Neon identity.
2. A read-only, authenticated bridge to the Android verified XP and reward ledgers.
3. Server-side authorization and privacy review for all linked account reads.
4. Tests proving that one account can never read another user's vehicles, trips, evidence or balances.

## Partner integrations

Vehicle-registry, FASTag, fuel, EV-charging and insurance services remain unavailable until official provider access and agreements exist. User-entered vehicle details and video plate matches must not be represented as official ownership verification.

## Acceptance criteria

- An unconfigured website shows a clear connection error rather than sample records.
- A new account starts with only its real authenticated profile and no invented vehicle or journey.
- Route history contains actual browser GPS captures only.
- Browser GPS never creates a safety score, XP or reward points.
- The website does not display unlinked Android balances or ranks.
- Video analysis results identify observations and uncertainty without automatic penalties.
