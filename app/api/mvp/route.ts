import type { MvpSnapshot } from "@/lib/mvp/types";
import { requireUser } from "@/lib/server/auth";
import { apiError, apiSuccess } from "@/lib/server/http";
import {
  serializeProfile,
  serializeTrip,
  serializeVehicle,
  serializeVideoAnalysis,
} from "@/lib/server/serializers";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if (auth.error || !auth.supabase || !auth.user) {
    return apiError(auth.error ?? "Unauthorized", auth.status);
  }

  const { supabase, user } = auth;
  const [profileResult, vehiclesResult, tripsResult, analysesResult] = await Promise.all([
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
    supabase
      .from("video_analyses")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const queryError =
    profileResult.error ??
    vehiclesResult.error ??
    tripsResult.error ??
    analysesResult.error;
  if (queryError) {
    return apiError("Could not load your CrediSafe account data", 500, queryError.message);
  }
  if (!profileResult.data) {
    return apiError("Driver profile is missing. Sign out and back in to refresh account setup.", 500);
  }

  const analysisIds = (analysesResult.data ?? []).map((row) => row.id);
  const detectionsResult = analysisIds.length
    ? await supabase
        .from("video_plate_detections")
        .select("*")
        .in("analysis_id", analysisIds)
        .order("confidence", { ascending: false })
    : { data: [], error: null };

  if (detectionsResult.error) {
    return apiError("Could not load video-verification evidence", 500, detectionsResult.error.message);
  }

  const detectionsByAnalysis = new Map<string, any[]>();
  for (const detection of detectionsResult.data ?? []) {
    const current = detectionsByAnalysis.get(detection.analysis_id) ?? [];
    current.push(detection);
    detectionsByAnalysis.set(detection.analysis_id, current);
  }

  const snapshot: MvpSnapshot = {
    profile: serializeProfile(profileResult.data),
    vehicles: (vehiclesResult.data ?? []).map(serializeVehicle),
    trips: (tripsResult.data ?? []).map(serializeTrip),
    videoAnalyses: (analysesResult.data ?? []).map((row) =>
      serializeVideoAnalysis(row, detectionsByAnalysis.get(row.id) ?? []),
    ),
    backendMode: "supabase",
  };

  return apiSuccess(snapshot);
}
