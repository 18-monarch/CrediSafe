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
  verificationStatus?: "verified";
  safetyScore?: number;
  xpEarned?: number;
  rewardPointsEarned?: number;
  rulesetVersion?: string;
  mobilityMode?: string;
}

export interface VerifiedProgress {
  totalXp: number;
  rewardPoints: number;
  currentLevel: number;
  verifiedTripCount: number;
  verifiedDistanceKm: number;
}

export interface AndroidAppStatus {
  platform: "ANDROID";
  versionName: string;
  versionCode: number;
  distributionChannel: string;
  lastSeenAt: string;
}

export interface MvpSnapshot {
  profile: DriverProfile;
  vehicles: Vehicle[];
  trips: Trip[];
  verifiedProgress?: VerifiedProgress;
  androidApp?: AndroidAppStatus | null;
  syncedAt?: string;
  /** The signed website-to-Android session exists, even if the Android API is temporarily unreachable. */
  accountLinked?: boolean;
  backendMode: "credisafe" | "supabase" | "unconfigured" | "unavailable";
}

export interface TripResultInput {
  vehicleId?: string | null;
  startedAt: string;
  endedAt: string;
  points: GpsPoint[];
}
