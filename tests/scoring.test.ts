import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateGpsTrip,
  calculateXpBreakdown,
  createSimulatedTrip,
  haversineKm,
  levelFromXp,
  levelProgress,
  resolveStreak,
} from "../lib/mvp/scoring";

test("safe-city simulation uses Android XP_RULESET_V1 as a preview only", () => {
  const trip = createSimulatedTrip(null, "safe_city");
  assert.equal(trip.safetyScore, 97);
  assert.equal(trip.xpEarned, 25);
  assert.equal(trip.rewardPointsEarned, 0);
  assert.equal(trip.xpBreakdown.version, "XP_RULESET_V1");
  assert.equal(trip.xpBreakdown.total, 25);
  assert.equal(trip.xpBreakdown.rewardEligible, false);
  assert.equal(trip.distanceKm, 8.4);
  assert.equal(trip.mode, "simulation");
  assert.match(trip.xpBreakdown.note, /does not change your account XP/i);
});

test("driver levels and progress use Android's numeric level formula", () => {
  assert.equal(levelFromXp(0), "Level 1");
  assert.equal(levelFromXp(99), "Level 1");
  assert.equal(levelFromXp(100), "Level 2");
  assert.equal(levelFromXp(282), "Level 2");
  assert.equal(levelFromXp(283), "Level 3");
  assert.equal(levelFromXp(520), "Level 4");
  assert.equal(levelFromXp(800), "Level 5");
  assert.equal(levelFromXp(2700), "Level 10");
  assert.equal(levelProgress(750).progress, 82);
  assert.equal(levelProgress(750).remaining, 50);
});

test("haversine distance is geographically reasonable", () => {
  const distance = haversineKm({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 });
  assert.ok(distance > 110 && distance < 112);
});

test("web GPS does not invent a posted 60 km/h limit or award confirmed XP", () => {
  const startedAt = new Date("2026-06-21T10:00:00.000Z");
  const points = [
    { latitude: 22.3000, longitude: 73.2000, timestamp: startedAt.getTime(), accuracy: 8, speed: 0, heading: 0 },
    { latitude: 22.3000, longitude: 73.2025, timestamp: startedAt.getTime() + 10_000, accuracy: 8, speed: 24, heading: 90 },
    { latitude: 22.3000, longitude: 73.2050, timestamp: startedAt.getTime() + 20_000, accuracy: 8, speed: 24, heading: 90 },
  ];
  const trip = calculateGpsTrip({
    mode: "gps",
    startedAt: startedAt.toISOString(),
    endedAt: new Date(startedAt.getTime() + 20_000).toISOString(),
    points,
  });
  assert.equal(trip.majorOverspeedEvents, 0);
  assert.equal(trip.overspeedEvents, 0);
  assert.equal(trip.xpBreakdown.version, "WEB_GPS_PREVIEW_V4");
  assert.equal(trip.safetyScore, 0, "Browser GPS has no verified safety score");
  assert.equal(trip.rewardPointsEarned, 0);
  assert.ok(trip.maximumSpeedKmh >= 86);
  assert.equal(trip.xpEarned, 0, "A 20-second test trip is too short for XP");
});

test("shared XP formula is an estimate only and never mints web rewards", () => {
  const result = calculateXpBreakdown({
    mode: "simulation",
    safetyScore: 97,
    distanceKm: 8.4,
    durationSeconds: 900,
    gpsQuality: 0.95,
    overspeedEvents: 0,
    majorOverspeedEvents: 0,
    streakDays: 4,
    firstTripOfDay: true,
  });
  assert.equal(result.xpEarned, 25);
  assert.equal(result.rewardPointsEarned, 0);
  assert.equal(result.xpBreakdown.version, "XP_RULESET_V1");
  assert.equal(result.xpBreakdown.rewardEligible, false);
  assert.ok(result.xpBreakdown.items.some((item) => item.code === "exposure_factor"));
  assert.ok(result.xpBreakdown.items.some((item) => item.code === "quality_factor"));
  assert.ok(result.xpBreakdown.items.some((item) => item.code === "confirmed_total"));
});

test("streak bonus is awarded only on the first trip of a new day", () => {
  const sameDay = resolveStreak("2026-06-25", 4, "2026-06-25T18:00:00.000Z");
  assert.equal(sameDay.streakDays, 4);
  assert.equal(sameDay.firstTripOfDay, false);

  const nextDay = resolveStreak("2026-06-25", 4, "2026-06-26T08:00:00.000Z");
  assert.equal(nextDay.streakDays, 5);
  assert.equal(nextDay.firstTripOfDay, true);
});
