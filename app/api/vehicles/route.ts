import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { requestCrediSafeApi } from "@/lib/server/credisafeApi";
import { apiError, apiSuccess } from "@/lib/server/http";
import { serializeVehicle } from "@/lib/server/serializers";

const schema = z.object({
  registrationNumber: z.string().trim().min(4).max(20),
  makeModel: z.string().trim().min(2).max(80),
  vehicleType: z.enum(["car", "bike", "scooter", "other"]),
  isPrimary: z.boolean().default(true),
});

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return apiError("Cross-origin request rejected", 403);
  }

  const auth = await requireUser();
  if (auth.error || !auth.supabase || !auth.user) return apiError(auth.error ?? "Unauthorized", auth.status);

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return apiError("Invalid vehicle details", 422, parsed.error.flatten());

  try {
    const linked = await requestCrediSafeApi(auth.user.id, "/web/vehicles", {
      method: "POST",
      body: JSON.stringify(parsed.data),
    });
    if (linked.linked && linked.response) {
      const body = await linked.response.json().catch(() => ({}));
      if (!linked.response.ok) return apiError(body?.error?.message ?? "Could not add vehicle", linked.response.status);
      return apiSuccess(body, 201);
    }
  } catch (error) {
    return apiError(error instanceof Error ? error.message : "Could not add vehicle", 503);
  }

  // Until account linking, keep user-entered vehicle details in their original
  // Supabase account. These records remain unverified.
  if (parsed.data.isPrimary) {
    const { error: clearPrimaryError } = await auth.supabase
      .from("vehicles").update({ is_primary: false }).eq("user_id", auth.user.id);
    if (clearPrimaryError) return apiError("Could not update primary vehicle", 500, clearPrimaryError.message);
  }

  const { data, error } = await auth.supabase
    .from("vehicles")
    .insert({
      user_id: auth.user.id,
      registration_number: parsed.data.registrationNumber.toUpperCase(),
      make_model: parsed.data.makeModel,
      vehicle_type: parsed.data.vehicleType,
      is_primary: parsed.data.isPrimary,
      verification_status: "pending",
    })
    .select("*")
    .single();

  if (error || !data) return apiError("Could not add vehicle", 500, error?.message);
  return apiSuccess(serializeVehicle(data), 201);
}
