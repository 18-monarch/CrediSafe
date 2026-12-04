# CrediSafe XP and reward contract

**Current shared ruleset:** `XP_RULESET_V1`  
**Android safety evidence layer:** `SAFETY_RULESET_V2_PILOT`

CrediSafe separates **lifetime XP** from **spendable reward points**. The Android API is the only authority that confirms either value. Android calculates a local estimate for immediate feedback; the server independently checks stored telemetry before recording a confirmed result.

## Shared XP calculation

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

The preview/award calculation is:

`round((8 + 22 × clamp((safetyScore - 50) / 45, 0, 1)) × exposureFactor × qualityFactor)`

The result is clamped to **5–38 XP** for an eligible trip. The local Android and website preview implementations use the same constants and formula. The website's output is only an illustration: it is never added to a user balance.

## Eligibility and server evidence

The shared basic eligibility thresholds are:

- Distance at least **500 metres**.
- Duration at least **120 seconds**.
- GPS quality at least **35%**.
- Telemetry quality at least **35%**.

The backend applies stricter evidence requirements before it confirms a real journey:

- Reconstructed GPS quality at least **45%**.
- Reconstructed telemetry quality at least **60%**.
- Motion/orientation sample coverage at least **60%**.
- A chronological, persisted telemetry upload.
- Server-side corroboration of safety events.
- High-risk telemetry-integrity flags can result in review or rejection.

A journey can therefore look eligible in the local preview but receive no confirmed XP from the server. This is intentional: a phone-side estimate is not proof of a real drive.

Walking, running, cycling, still sessions, possible rail/transit, implausible speed, mock-location evidence and suspicious GPS jumps are handled by the mobility and integrity checks. Unknown road speed limits never create overspeed penalties.

## XP caps

The Android server enforces:

| Limit | Value |
|---|---:|
| Per trip | 38 XP |
| Per UTC day | 100 XP |
| Per UTC week | 450 XP |
| Completion awards per UTC day | 5 |

The server applies caps when the verified reward is issued. A delayed upload is evaluated in the server award window, not the date on which the phone originally recorded the trip.

## Levels

Android and web use the same numeric level formula:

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

Levels are derived from lifetime XP. The web account currently remains separate from Android/Neon identity, so identical formulas do not mean the accounts share a balance.

## Reward points

- Confirmed Android journeys earn `floor(confirmed XP / 2)` reward points.
- Only the Android server ledger can mint confirmed reward points.
- Local estimates, browser GPS previews and website simulations issue **zero** reward points.
- The website reward catalogue is presentation-only; web redemption is disabled until there is a verified shared ledger and identity link.

## Website behaviour

The website uses `XP_RULESET_V1` to explain what an example journey might earn. It can save browser GPS route metrics and simulation examples for demonstration/history, but it does not verify Android sensor evidence.

Website previews do not change:
- Account lifetime XP.
- Reward points.
- Streaks.
- Levels.
- Leaderboard ranking.
- Redeemable voucher claims.

A browser GPS journey has no verified safety score. A simulation score is synthetic and must be labelled as a demo, never as a driver's actual safety result.

## Data and idempotency rules

- The server validates ownership and the uploaded telemetry before XP is confirmed.
- Each confirmed trip must have one immutable XP ledger award and one reward-ledger entry.
- User totals and ledger records update in the same database transaction.
- Duplicate finalization must not double-award XP or points.
- Interrupted Android recordings remain visible as interrupted/review records and earn nothing.
- Ruleset versions are stored with the confirmed trip so historical results remain explainable.

## Product limitations

These rules do not make CrediSafe a certified insurance risk score or prove that a compromised device cannot fabricate telemetry. The model is a versioned pilot. Thresholds, event precision/recall and device compatibility still require independently labelled real-world validation.
