import type { DriverProfile, Trip, Vehicle } from "@/lib/mvp/types";

export function serializeProfile(row: any): DriverProfile {
  return {
    id: row.id,
    fullName: row.full_name ?? "",
    city: row.city || "",
  };
}

export function serializeVehicle(row: any): Vehicle {
  const status = row.verification_status;
  return {
    id: row.id,
    registrationNumber: row.registration_number,
    makeModel: row.make_model,
    vehicleType: row.vehicle_type,
    isPrimary: Boolean(row.is_primary),
    // The old "simulated" state was only a placeholder, not verification.
    verificationStatus:
      status === "verified" ? "verified" : "pending",
    createdAt: row.created_at,
  };
}

export function serializeTrip(row: any): Trip {
  return {
    id: row.id,
    mode: "gps",
    vehicleId: row.vehicle_id ?? null,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    distanceKm: Number(row.distance_km ?? 0),
    durationSeconds: Number(row.duration_seconds ?? 0),
    averageSpeedKmh: Number(row.average_speed_kmh ?? 0),
    maximumSpeedKmh: Number(row.maximum_speed_kmh ?? 0),
    gpsQuality: Number(row.gps_quality ?? 0),
    pointCount: Number(row.metadata?.pointCount ?? 0),
  };
}

