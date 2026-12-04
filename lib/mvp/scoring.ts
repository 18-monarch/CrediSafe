import type { GpsPoint, Trip, TripResultInput } from "./types";

const EARTH_RADIUS_KM = 6371;

export function haversineKm(
  a: Pick<GpsPoint, "latitude" | "longitude">,
  b: Pick<GpsPoint, "latitude" | "longitude">,
) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const dLat = lat2 - lat1;
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function normalizeGpsPoints(points: GpsPoint[]) {
  return [...points]
    .filter(
      (point) =>
        Number.isFinite(point.latitude) &&
        Number.isFinite(point.longitude) &&
        Number.isFinite(point.timestamp) &&
        point.accuracy > 0 &&
        point.accuracy <= 100,
    )
    .sort((a, b) => a.timestamp - b.timestamp)
    .filter((point, index, all) => index === 0 || point.timestamp > all[index - 1].timestamp);
}

/**
 * Summarises a browser GPS capture as route metrics only.
 * It deliberately does not calculate a safety score or issue XP/rewards:
 * browser GPS does not contain the Android motion and server evidence needed
 * to validate a real driving outcome.
 */
export function calculateGpsTrip(input: TripResultInput): Omit<Trip, "id"> {
  const points = normalizeGpsPoints(input.points);
  const start = new Date(input.startedAt);
  const end = new Date(input.endedAt);
  const durationSeconds = Math.max(0, Math.round((end.getTime() - start.getTime()) / 1000));

  let distanceKm = 0;
  let maximumSpeedKmh = 0;
  let weightedSpeed = 0;
  let weightedSeconds = 0;

  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const seconds = (current.timestamp - previous.timestamp) / 1000;
    if (seconds <= 0 || seconds > 180) continue;

    const segmentDistance = haversineKm(previous, current);
    const gpsSpeed = current.speed;
    const speedKmh =
      gpsSpeed !== null && Number.isFinite(gpsSpeed) && gpsSpeed >= 0 && gpsSpeed <= 55
        ? gpsSpeed * 3.6
        : segmentDistance / (seconds / 3600);

    if (!Number.isFinite(speedKmh) || speedKmh > 180 || segmentDistance > 4) continue;

    distanceKm += segmentDistance;
    maximumSpeedKmh = Math.max(maximumSpeedKmh, speedKmh);
    weightedSpeed += speedKmh * seconds;
    weightedSeconds += seconds;
  }

  const averageAccuracy = points.length
    ? points.reduce((sum, point) => sum + point.accuracy, 0) / points.length
    : 100;
  const validPointRatio = input.points.length
    ? points.length / input.points.length
    : 0;
  const accuracyFactor = Math.max(0, Math.min(1, 1 - averageAccuracy / 100));
  const gpsQuality = Math.max(
    0,
    Math.min(1, Math.round((validPointRatio * 70 + accuracyFactor * 30) * 100) / 100),
  );
  const averageSpeedKmh =
    weightedSeconds > 0
      ? weightedSpeed / weightedSeconds
      : durationSeconds > 0
        ? distanceKm / (durationSeconds / 3600)
        : 0;

  return {
    mode: "gps",
    vehicleId: input.vehicleId ?? null,
    startedAt: start.toISOString(),
    endedAt: end.toISOString(),
    distanceKm: Math.round(distanceKm * 100) / 100,
    durationSeconds,
    averageSpeedKmh: Math.round(averageSpeedKmh * 10) / 10,
    maximumSpeedKmh: Math.round(maximumSpeedKmh * 10) / 10,
    gpsQuality,
    pointCount: points.length,
  };
}
