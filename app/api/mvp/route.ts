import type { MvpSnapshot } from "@/lib/mvp/types";
import { requireUser } from "@/lib/server/auth";
import { apiError, apiSuccess } from "@/lib/server/http";
import {
  serializeProfile,
  serializeTrip,
  serializeVehicle,
} from "@/lib/server/serializers";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if (auth.error || !auth.supabase || !auth.user) {
    return apiError(auth.error ?? "Unauthorized", auth.status);
  }

  const { supabase, user } = auth;
  const [profileResult, vehiclesResult, tripsResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("id,full_name,city")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("vehicles")
      .select("*")
      .eq("user_id", user.id)
      .order("is_primary", { ascending: false })
      .order("created_at", { ascending: false }),
    // Only actual browser GPS captures are surfaced. Historical simulation
    // rows are intentionally excluded from the product UI.
    supabase
      .from("trips")
      .select("*")
      .eq("user_id", user.id)
      .eq("mode", "gps")
      .order("ended_at", { ascending: false })
      .limit(30),
  ]);

  const queryError =
    profileResult.error ??
    vehiclesResult.error ??
    tripsResult.error;
  if (queryError) {
    return apiError("Could not load your CrediSafe account data", 500, queryError.message);
  }
  if (!profileResult.data) {
    return apiError("Driver profile is missing. Sign out and back in to refresh account setup.", 500);
  }

  const snapshot: MvpSnapshot = {
    profile: serializeProfile(profileResult.data),
    vehicles: (vehiclesResult.data ?? []).map(serializeVehicle),
    trips: (tripsResult.data ?? []).map(serializeTrip),
    backendMode: "supabase",
  };

  return apiSuccess(snapshot);
}
