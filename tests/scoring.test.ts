import assert from "node:assert/strict";
import test from "node:test";
import { calculateGpsTrip, haversineKm, normalizeGpsPoints } from "../lib/mvp/scoring";
import type { GpsPoint } from "../lib/mvp/types";

function point(
  latitude: number,
  longitude: number,
  timestamp: number,
  accuracy = 8,
  speed: number | null = null,
): GpsPoint {
  return { latitude, longitude, timestamp, accuracy, speed, heading: null };
}

test("haversine distance is geographically reasonable", () => {
  const distance = haversineKm(
    { latitude: 0, longitude: 0 },
    { latitude: 1, longitude: 0 },
  );
  assert.ok(distance > 110 && distance < 112);
});

test("normalizes actual browser GPS samples by validity and timestamp", () => {
  const start = Date.parse("2026-12-04T08:00:00.000Z");
  const samples = [
    point(22.3, 73.2, start + 10_000),
    point(22.3, 73.201, start, 8),
    point(22.3, 73.202, start + 20_000, 150),
    point(22.3, 73.2015, start + 15_000),
  ];
  const normalized = normalizeGpsPoints(samples);
  assert.equal(normalized.length, 3);
  assert.deepEqual(
    normalized.map((sample) => sample.timestamp),
    [start, start + 10_000, start + 15_000],
  );
});

test("records measured route metrics without inventing a safety score or rewards", () => {
  const start = Date.parse("2026-12-04T08:00:00.000Z");
  const samples = [
    point(22.3, 73.2, start, 8, 0),
    point(22.3, 73.201, start + 10_000, 8, 10),
    point(22.3, 73.202, start + 20_000, 8, 10),
  ];

  const route = calculateGpsTrip({
    startedAt: new Date(start).toISOString(),
    endedAt: new Date(start + 20_000).toISOString(),
    points: samples,
  });

  assert.equal(route.mode, "gps");
  assert.equal(route.durationSeconds, 20);
  assert.equal(route.pointCount, 3);
  assert.ok(route.distanceKm > 0);
  assert.ok(route.averageSpeedKmh > 0);
  assert.ok(route.maximumSpeedKmh > 0);
  assert.ok(route.gpsQuality > 0 && route.gpsQuality <= 1);
  assert.equal("safetyScore" in route, false);
  assert.equal("xpEarned" in route, false);
  assert.equal("rewardPointsEarned" in route, false);
  assert.equal("xpBreakdown" in route, false);
});

test("rejects invalid GPS samples and does not bridge long recording gaps", () => {
  const start = Date.parse("2026-12-04T08:00:00.000Z");
  const samples = [
    point(22.3, 73.2, start),
    point(22.3, 73.201, start + 10_000),
    point(22.3, 73.202, start + 10_000 + 181_000),
  ];

  const route = calculateGpsTrip({
    startedAt: new Date(start).toISOString(),
    endedAt: new Date(start + 191_000).toISOString(),
    points: samples,
  });

  assert.equal(route.pointCount, 3);
  assert.ok(route.distanceKm < 0.2, "a long gap must not be treated as continuous travel");
});
