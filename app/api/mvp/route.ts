import type { MvpSnapshot } from "@/lib/mvp/types";
import { requireUser } from "@/lib/server/auth";
import { requestCrediSafeApi } from "@/lib/server/credisafeApi";
import { apiError, apiSuccess } from "@/lib/server/http";
import { serializeProfile, serializeTrip, serializeVehicle } from "@/lib/server/serializers";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if (auth.error || !auth.supabase || !auth.user) {
    return apiError(auth.error ?? "Unauthorized", auth.status);
  }

  // A linked account always reads the Android API as its source of truth.
  // Never fall back to Supabase XP/trips if the authoritative API is unavailable.
  try {
    const linked = await requestCrediSafeApi(auth.user.id, "/web/me");
    if (linked.linked && linked.response) {
      const body = await linked.response.json().catch(() => ({}));
      if (!linked.response.ok) {
        return apiError(body?.error?.message ?? "Verified Android account data is temporarily unavailable.", linked.response.status);
      }
      const snapshot: MvpSnapshot = {
        profile: {
          id: '',
          fullName: body.account.name ?? "",
          city: body.account.city ?? "",
        },
        vehicles: body.vehicles ?? [],
        trips: body.trips ?? [],
        verifiedProgress: body.verifiedProgress,
        androidApp: body.androidApp ?? null,
        syncedAt: body.checkedAt ?? new Date().toISOString(),
        accountLinked: true,
        backendMode: "credisafe",
      };
      return apiSuccess(snapshot);
    }
  } catch (error) {
    return apiError(error instanceof Error ? error.message : "CrediSafe account data is unavailable.", 503);
  }

  // Existing Supabase-only accounts continue to work until the user explicitly
  // links an Android account. Their data is not mixed with verified Android data.
  const { supabase, user } = auth;
  const [profileResult, vehiclesResult, tripsResult] = await Promise.all([
    supabase.from("profiles").select("id,full_name,city").eq("id", user.id).maybeSingle(),
    supabase.from("vehicles").select("*").eq("user_id", user.id)
      .order("is_primary", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("trips").select("*").eq("user_id", user.id).eq("mode", "gps")
      .order("ended_at", { ascending: false }).limit(30),
  ]);

  const queryError = profileResult.error ?? vehiclesResult.error ?? tripsResult.error;
  if (queryError) return apiError("Could not load your CrediSafe account data", 500, queryError.message);
  if (!profileResult.data) return apiError("Driver profile is missing. Sign out and back in to refresh account setup.", 500);

  const snapshot: MvpSnapshot = {
    profile: serializeProfile(profileResult.data),
    vehicles: (vehiclesResult.data ?? []).map(serializeVehicle),
    trips: (tripsResult.data ?? []).map(serializeTrip),
    accountLinked: false,
    backendMode: "supabase",
  };
  return apiSuccess(snapshot);
}
