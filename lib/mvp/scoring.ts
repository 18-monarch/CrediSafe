import type {
  DriverLevel,
  GpsPoint,
  SafetyEvent,
  Trip,
  TripResultInput,
  TripMode,
  XpBreakdown,
  XpBreakdownItem,
} from "./types";

const EARTH_RADIUS_KM = 6371;
// Browser GPS has no verified road limit; never invent a universal legal limit.

export const XP_ENGINE_VERSION = "XP_RULESET_V1";
export const XP_PER_TRIP_CAP = 38;
export const MIN_XP_DISTANCE_KM = 0.5;
export const MIN_XP_DURATION_SECONDS = 120;
export const MIN_XP_GPS_QUALITY = 0.35;
export const XP_RULESET = {
  completionBaseXp: 8,
  maxSafetyBonusXp: 22,
  minSafetyScoreForBonus: 50,
  safetyScoreRange: 45,
  exposureBenchmarkMinutes: 20,
  minExposureFactor: 0.75,
  maxExposureFactor: 1.25,
  minQualityFactor: 0.70,
  maxQualityFactor: 1.00,
  minConfirmedTripXp: 5,
  maxConfirmedTripXp: 38,
} as const;

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function totalXpRequiredForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.round(100 * Math.pow(level - 1, 1.5));
}

function numericLevel(level: DriverLevel): number {
  const parsed = Number(level.replace(/^Level\\s+/i, ""));
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
}

export function levelFromXp(totalXp: number): DriverLevel {
  const safeTotal = Math.max(0, Math.trunc(Number.isFinite(totalXp) ? totalXp : 0));
  let level = 1;
  while (totalXpRequiredForLevel(level + 1) <= safeTotal && level < 1000) level++;
  return `Level ${level}`;
}

export function nextLevelTarget(level: DriverLevel) {
  return totalXpRequiredForLevel(numericLevel(level) + 1);
}

export function levelProgress(totalXp: number) {
  const level = levelFromXp(totalXp);
  const levelNumber = numericLevel(level);
  const floor = totalXpRequiredForLevel(levelNumber);
  const target = totalXpRequiredForLevel(levelNumber + 1);
  const span = Math.max(1, target - floor);
  const progress = clamp(Math.round(((totalXp - floor) / span) * 100), 0, 100);
  return {
    level,
    floor,
    target,
    progress,
    remaining: Math.max(0, target - totalXp),
  };
}

export function resolveStreak(lastTripDate: string | null, currentStreak: number, endedAt: string) {
  const tripDate = dateKey(endedAt);
  if (!lastTripDate) return { streakDays: 1, firstTripOfDay: true };
  if (lastTripDate === tripDate) return { streakDays: Math.max(1, currentStreak), firstTripOfDay: false };

  const previous = new Date(`${lastTripDate}T00:00:00.000Z`);
  const current = new Date(`${tripDate}T00:00:00.000Z`);
  const gapDays = Math.round((current.getTime() - previous.getTime()) / 86_400_000);
  return {
    streakDays: gapDays === 1 ? Math.max(1, currentStreak) + 1 : 1,
    firstTripOfDay: true,
  };
}

export function haversineKm(a: Pick<GpsPoint, "latitude" | "longitude">, b: Pick<GpsPoint, "latitude" | "longitude">) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function normalizeGpsPoints(points: GpsPoint[]) {
  return [...points]
    .filter((point) =>
      Number.isFinite(point.latitude) &&
      Number.isFinite(point.longitude) &&
      Number.isFinite(point.timestamp) &&
      point.accuracy > 0 &&
      point.accuracy <= 100,
    )
    .sort((a, b) => a.timestamp - b.timestamp)
    .filter((point, index, all) => index === 0 || point.timestamp > all[index - 1].timestamp);
}

function segmentSpeedKmh(previous: GpsPoint, current: GpsPoint) {
  if (current.speed !== null && Number.isFinite(current.speed) && current.speed >= 0 && current.speed <= 55) {
    return current.speed * 3.6;
  }
  const hours = (current.timestamp - previous.timestamp) / 3_600_000;
  if (hours <= 0) return 0;
  return haversineKm(previous, current) / hours;
}

export function calculateXpBreakdown(input: {
  mode: TripMode;
  safetyScore: number;
  distanceKm: number;
  durationSeconds: number;
  gpsQuality: number;
  overspeedEvents: number;
  majorOverspeedEvents: number;
  streakDays?: number;
  firstTripOfDay?: boolean;
}): { xpEarned: number; rewardPointsEarned: number; xpBreakdown: XpBreakdown } {
  // Web simulations use the Android ruleset as an educational preview only.
  // Neither browser GPS nor a simulation can mint confirmed XP or points.
  void input.streakDays;
  void input.firstTripOfDay;

  const safetyNormalized = clamp(
    (input.safetyScore - XP_RULESET.minSafetyScoreForBonus) / XP_RULESET.safetyScoreRange,
    0,
    1,
  );
  const safetyBonus = XP_RULESET.maxSafetyBonusXp * safetyNormalized;
  const activeMinutes = Math.max(0, input.durationSeconds / 60);
  const exposureFactor = clamp(
    Math.sqrt(activeMinutes / XP_RULESET.exposureBenchmarkMinutes),
    XP_RULESET.minExposureFactor,
    XP_RULESET.maxExposureFactor,
  );
  const qualityFactor = clamp(
    input.gpsQuality,
    XP_RULESET.minQualityFactor,
    XP_RULESET.maxQualityFactor,
  );
  const rawXp = Math.round(
    (XP_RULESET.completionBaseXp + safetyBonus) * exposureFactor * qualityFactor,
  );
  const estimatedXp = clamp(
    rawXp,
    XP_RULESET.minConfirmedTripXp,
    XP_RULESET.maxConfirmedTripXp,
  );
  const items: XpBreakdownItem[] = [
    {
      code: "completion",
      label: "Eligible journey completion",
      points: XP_RULESET.completionBaseXp,
      detail: "Android XP_RULESET_V1 completion base.",
    },
    {
      code: "safety",
      label: `Estimated safety bonus (${input.safetyScore}/100)`,
      points: Math.round(safetyBonus),
      detail: "Preview only; browser GPS cannot verify phone motion evidence.",
    },
    {
      code: "exposure_factor",
      label: "Journey duration factor",
      points: 0,
      detail: `${exposureFactor.toFixed(2)}× exposure factor for ${activeMinutes.toFixed(1)} minutes.`,
    },
    {
      code: "quality_factor",
      label: "GPS quality factor",
      points: 0,
      detail: `${qualityFactor.toFixed(2)}× quality factor; Android independently validates GPS and sensor evidence.`,
    },
    {
      code: "confirmed_total",
      label: "Estimated XP (not credited)",
      points: estimatedXp,
      detail: "Illustrative XP only. Confirmed progression comes from validated Android trips.",
    },
  ];

  return {
    xpEarned: estimatedXp,
    rewardPointsEarned: 0,
    xpBreakdown: {
      version: XP_ENGINE_VERSION,
      eligible: true,
      rewardEligible: false,
      subtotal: rawXp,
      cap: XP_RULESET.maxConfirmedTripXp,
      total: estimatedXp,
      items,
      note: input.mode === "simulation"
        ? "Simulation preview uses Android XP_RULESET_V1 for illustration. It does not change your account XP, streak, leaderboard or spendable rewards."
        : "Browser GPS is an unverified route preview. No safety score, XP, streak or reward points are confirmed; complete a validated journey in the Android app.",
    },
  };
}

/** Backward-compatible helper retained for older callers. */
export function xpForScore(score: number, hasOverspeed: boolean) {
  return calculateXpBreakdown({
    mode: "simulation",
    safetyScore: score,
    distanceKm: 0,
    durationSeconds: 1,
    gpsQuality: 1,
    overspeedEvents: hasOverspeed ? 1 : 0,
    majorOverspeedEvents: 0,
  }).xpEarned;
}

export function calculateGpsTrip(input: TripResultInput): Omit<Trip, "id"> {
  const points = normalizeGpsPoints(input.points ?? []);
  const start = new Date(input.startedAt);
  const end = new Date(input.endedAt);
  const durationSeconds = Math.max(1, Math.round((end.getTime() - start.getTime()) / 1000));

  let distanceKm = 0;
  let maxSpeedKmh = 0;
  let weightedSpeed = 0;
  let weightedSeconds = 0;
  let minorEvents = 0;
  let majorEvents = 0;
  let lastMinorAt = -Infinity;
  let lastMajorAt = -Infinity;
  const events: SafetyEvent[] = [];

  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const seconds = (current.timestamp - previous.timestamp) / 1000;
    if (seconds <= 0 || seconds > 180) continue;

    const segmentDistance = haversineKm(previous, current);
    const speedKmh = segmentSpeedKmh(previous, current);
    if (!Number.isFinite(speedKmh) || speedKmh > 180 || segmentDistance > 4) continue;

    distanceKm += segmentDistance;
    maxSpeedKmh = Math.max(maxSpeedKmh, speedKmh);
    weightedSpeed += speedKmh * seconds;
    weightedSeconds += seconds;

    // No trusted road limit was provided by a verified map-matching service.
    // We record GPS motion but do not issue speeding penalties from an
    // arbitrary fixed speed limit or infer safe driving from no events.
  }

  const validPointRatio = points.length === 0 ? 0 : points.length / Math.max(points.length, input.points?.length ?? points.length);
  const averageAccuracy = points.length
    ? points.reduce((sum, point) => sum + point.accuracy, 0) / points.length
    : 100;
  const gpsQuality = clamp(Math.round((validPointRatio * 70 + clamp(1 - averageAccuracy / 100, 0, 1) * 30) * 100) / 100, 0, 1);

  // The numeric field is kept for legacy schema compatibility only.
  // It is NOT a confirmed driver-behaviour score in browser GPS mode.
  const safetyScore = 0;

  const averageSpeedKmh = weightedSeconds > 0 ? weightedSpeed / weightedSeconds : durationSeconds > 0 ? distanceKm / (durationSeconds / 3600) : 0;
  const roundedDistance = round(distanceKm, 2);
  // Web GPS cannot corroborate phone-sensor events or trusted road limits.
  // Keep recorded trips for pilot review but do not mint authoritative XP.
  const reward = {
    xpEarned: 0,
    rewardPointsEarned: 0,
    xpBreakdown: {
      version: "WEB_GPS_PREVIEW_V4",
      eligible: false,
      rewardEligible: false,
      subtotal: 0,
      cap: 0,
      total: 0,
      items: [{
        code: "eligibility" as const,
        label: "Web GPS preview",
        points: 0,
        detail: "Full Android telematics verification is not available in a browser.",
      }],
      note: "GPS-only browser journey saved for review. No safety score or XP is confirmed.",
    },
  };

  return {
    mode: "gps",
    vehicleId: input.vehicleId ?? null,
    startedAt: start.toISOString(),
    endedAt: end.toISOString(),
    distanceKm: roundedDistance,
    durationSeconds,
    averageSpeedKmh: round(averageSpeedKmh, 1),
    maximumSpeedKmh: round(maxSpeedKmh, 1),
    overspeedEvents: minorEvents,
    majorOverspeedEvents: majorEvents,
    gpsQuality: round(gpsQuality, 2),
    safetyScore,
    xpEarned: reward.xpEarned,
    rewardPointsEarned: reward.rewardPointsEarned,
    xpBreakdown: reward.xpBreakdown,
    events,
  };
}

export function createSimulatedTrip(
  vehicleId?: string | null,
  preset: "safe_city" | "mixed_city" = "safe_city",
  streakDays = 1,
  firstTripOfDay = true,
): Omit<Trip, "id"> {
  const end = new Date();
  const durationSeconds = preset === "safe_city" ? 14 * 60 + 18 : 17 * 60 + 42;
  const start = new Date(end.getTime() - durationSeconds * 1000);

  if (preset === "mixed_city") {
    const safetyScore = 88;
    const base = {
      mode: "simulation" as const,
      vehicleId: vehicleId ?? null,
      startedAt: start.toISOString(),
      endedAt: end.toISOString(),
      distanceKm: 10.7,
      durationSeconds,
      averageSpeedKmh: 36.3,
      maximumSpeedKmh: 76,
      overspeedEvents: 2,
      majorOverspeedEvents: 0,
      gpsQuality: 0.96,
      safetyScore,
      events: [
        { type: "minor_overspeed" as const, severity: "medium" as const, penalty: 4, atSeconds: 268, detail: "68 km/h in a 60 km/h configured zone" },
        { type: "minor_overspeed" as const, severity: "medium" as const, penalty: 4, atSeconds: 721, detail: "72 km/h in a 60 km/h configured zone" },
      ],
    };
    const reward = calculateXpBreakdown({ ...base, streakDays, firstTripOfDay });
    return { ...base, xpEarned: reward.xpEarned, rewardPointsEarned: reward.rewardPointsEarned, xpBreakdown: reward.xpBreakdown };
  }

  const base = {
    mode: "simulation" as const,
    vehicleId: vehicleId ?? null,
    startedAt: start.toISOString(),
    endedAt: end.toISOString(),
    distanceKm: 8.4,
    durationSeconds,
    averageSpeedKmh: 35.3,
    maximumSpeedKmh: 59,
    overspeedEvents: 0,
    majorOverspeedEvents: 0,
    gpsQuality: 0.98,
    safetyScore: 97,
    events: [] as SafetyEvent[],
  };
  const reward = calculateXpBreakdown({ ...base, streakDays, firstTripOfDay });
  return { ...base, xpEarned: reward.xpEarned, rewardPointsEarned: reward.rewardPointsEarned, xpBreakdown: reward.xpBreakdown };
}

function dateKey(value: string) {
  return new Date(value).toISOString().slice(0, 10);
}

function round(value: number, digits: number) {
  const multiplier = 10 ** digits;
  return Math.round(value * multiplier) / multiplier;
}
