import type { MvpSnapshot } from "@/lib/mvp/types";
import { requireUser } from "@/lib/server/auth";
import { apiError, apiSuccess } from "@/lib/server/http";
import {
  serializeClaim,
  serializeProfile,
  serializeReward,
  serializeTrip,
  serializeVehicle,
  serializeVideoAnalysis,
} from "@/lib/server/serializers";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if (auth.error || !auth.supabase || !auth.user) return apiError(auth.error ?? "Unauthorized", auth.status);
  const { supabase, user } = auth;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) return apiError("Could not load driver profile", 500, profileError.message);
  if (!profile) return apiError("Driver profile is missing. Sign out and back in to refresh account setup.", 500);

  const [vehiclesResult, tripsResult, rewardsResult, claimsResult, analysesResult] = await Promise.all([
    supabase.from("vehicles").select("*").eq("user_id", user.id).order("is_primary", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("trips").select("*").eq("user_id", user.id).order("ended_at", { ascending: false }).limit(30),
    supabase.from("rewards").select("*").eq("active", true).order("points_cost", { ascending: true }),
    supabase.from("reward_claims").select("*, rewards(title)").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("video_analyses").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
  ]);

  const queryError = vehiclesResult.error ?? tripsResult.error ?? rewardsResult.error ?? claimsResult.error ?? analysesResult.error;
  if (queryError) return apiError("Could not load the product dashboard", 500, queryError.message);

  const analysisIds = (analysesResult.data ?? []).map((row) => row.id);
  const detectionsResult = analysisIds.length
    ? await supabase.from("video_plate_detections").select("*").in("analysis_id", analysisIds).order("confidence", { ascending: false })
    : { data: [], error: null };
  if (detectionsResult.error) return apiError("Could not load video-verification evidence", 500, detectionsResult.error.message);
  const detectionsByAnalysis = new Map<string, any[]>();
  for (const detection of detectionsResult.data ?? []) {
    const current = detectionsByAnalysis.get(detection.analysis_id) ?? [];
    current.push(detection);
    detectionsByAnalysis.set(detection.analysis_id, current);
  }

  const snapshot: MvpSnapshot = {
    profile: serializeProfile(profile),
    vehicles: (vehiclesResult.data ?? []).map(serializeVehicle),
    trips: (tripsResult.data ?? []).map(serializeTrip),
    rewards: (rewardsResult.data ?? []).map(serializeReward),
    claims: (claimsResult.data ?? []).map(serializeClaim),
    leaderboard: [],
    videoAnalyses: (analysesResult.data ?? []).map((row) => serializeVideoAnalysis(row, detectionsByAnalysis.get(row.id) ?? [])),
    backendMode: "supabase",
  };

  return apiSuccess(snapshot);
}
