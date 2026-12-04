export interface DriverProfile {
  id: string;
  fullName: string;
  city: string;
}

export interface Vehicle {
  id: string;
  registrationNumber: string;
  makeModel: string;
  vehicleType: "car" | "bike" | "scooter" | "other";
  isPrimary: boolean;
  verificationStatus: "pending" | "verified";
  createdAt: string;
}

export interface GpsPoint {
  latitude: number;
  longitude: number;
  timestamp: number;
  accuracy: number;
  speed: number | null;
  heading: number | null;
}

export interface Trip {
  id: string;
  mode: "gps";
  vehicleId: string | null;
  startedAt: string;
  endedAt: string;
  distanceKm: number;
  durationSeconds: number;
  averageSpeedKmh: number;
  maximumSpeedKmh: number;
  gpsQuality: number;
  pointCount: number;
}

export interface MvpSnapshot {
  profile: DriverProfile;
  vehicles: Vehicle[];
  trips: Trip[];
  backendMode: "supabase" | "unconfigured" | "unavailable";
}

export interface TripResultInput {
  vehicleId?: string | null;
  startedAt: string;
  endedAt: string;
  points: GpsPoint[];
}
