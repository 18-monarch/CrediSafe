# CrediSafe XP and Reward Contract

**Android award ruleset:** `XP_RULESET_V1`  
**Android safety evidence layer:** `SAFETY_RULESET_V2_PILOT`

CrediSafe separates **lifetime XP** from **spendable reward points**. The Android API is the only authority that confirms either value. Android may show a provisional local estimate while a journey is processing; the server independently checks persisted telemetry before recording a confirmed result.

## Android XP calculation

| Component | Ruleset value |
|---|---:|
| Eligible-trip completion base | 8 XP |
| Maximum safety bonus | 22 XP |
| Safety bonus begins | 50/100 |
| Safety score range | 45 points |
| Exposure benchmark | 20 minutes |
| Exposure multiplier | 0.75× to 1.25× |
| Telemetry quality multiplier | 0.70× to 1.00× |
| Minimum eligible trip XP | 5 XP |
| Maximum XP per trip | 38 XP |

The calculation is:

`round((8 + 22 × clamp((safetyScore - 50) / 45, 0, 1)) × exposureFactor × qualityFactor)`

The result is clamped to **5–38 XP** for an eligible trip. A phone-side estimate is not proof of a real drive and is not a confirmed account award.

## Phone/server rule parity

The Kotlin phone-side preview in `app/src/main/java/com/credisafe/mobile/domain/XpEngine.kt` and the authoritative TypeScript award service in `backend/src/services/xpEngineService.ts` independently implement `XP_RULESET_V1`. Their award parameters and level formula are aligned, but they are separate source files—not a shared library.

The phone calculator is provisional. The backend reconstructs evidence from persisted telemetry, recalculates the safety score, validates eligibility and applies account caps before issuing an award. Keep parity tests around the shared rule vectors whenever either implementation changes.

The website does not implement or call this award calculator.

## Eligibility and server evidence

The basic phone-side eligibility thresholds are:

- Distance at least **500 metres**.
- Duration at least **120 seconds**.
- GPS quality at least **35%**.
- Telemetry quality at least **35%**.

The backend applies stricter evidence requirements before confirming a real journey:

- Reconstructed GPS quality at least **45%**.
- Reconstructed telemetry quality at least **60%**.
- Motion/orientation sample coverage at least **60%**.
- Chronological, persisted telemetry upload.
- Server-side corroboration of safety events.
- High-risk telemetry-integrity flags can result in review or rejection.

A journey can appear eligible locally and still receive no confirmed XP from the server. This is intentional.

Walking, running, cycling, still sessions, possible rail/transit, implausible speed, mock-location evidence and suspicious GPS jumps are handled by mobility and integrity checks. Unknown road speed limits never create overspeed penalties.

## Android XP caps

| Limit | Value |
|---|---:|
| Per trip | 38 XP |
| Per UTC day | 100 XP |
| Per UTC week | 450 XP |
| Completion awards per UTC day | 5 |

The server applies caps when the verified reward is issued. Delayed uploads are evaluated in the server award window, not the original phone-recording date.

## Levels

Android levels use:

`XP required for Level L = round(100 × (L - 1)^1.5)`

Examples:

| Level | Total XP required |
|---|---:|
| Level 1 | 0 |
| Level 2 | 100 |
| Level 3 | 283 |
| Level 4 | 520 |
| Level 5 | 800 |
| Level 6 | 1,118 |
| Level 10 | 2,700 |

## Reward points

- Confirmed Android journeys earn `floor(confirmed XP / 2)` reward points.
- Only the Android server ledger can mint confirmed reward points.
- Website accounts are not connected to the Android/Neon reward ledger.
- The website does not calculate XP, display an unlinked balance, create voucher examples or issue claim codes.

## Website behaviour

The website can measure actual browser GPS route metrics in the current page session while the page stays visible. New browser captures are not persisted as trips. Browser GPS does not include the Android motion evidence or road context required to verify a drive; it therefore does not calculate a safety score or update XP, levels, streaks, leaderboard ranking or rewards.

The website does not run an XP preview formula and does not generate simulated trips. Previously stored legacy records, where present, must not be represented as Android-verified results.

## Data and idempotency rules

- The server validates ownership and uploaded telemetry before XP is confirmed.
- Each confirmed trip must have one immutable XP ledger award and one reward-ledger entry.
- User totals and ledger records update in the same database transaction.
- Duplicate finalization must not double-award XP or points.
- Interrupted Android recordings remain classified as interrupted and earn nothing.
- Ruleset versions are stored with confirmed trips so historical results remain explainable.

## Product limitations

These rules do not make CrediSafe a certified insurance risk score or prove that a compromised phone cannot fabricate telemetry. The model remains a versioned pilot. Thresholds, event precision/recall and device compatibility require independently labelled real-world validation.
