import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { requestCrediSafeApi } from "@/lib/server/credisafeApi";
import { apiError, apiSuccess } from "@/lib/server/http";
import { serializeProfile } from "@/lib/server/serializers";

const schema = z.object({
  fullName: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
});

export async function PATCH(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return apiError("Cross-origin request rejected", 403);
  }

  const auth = await requireUser();
  if (auth.error || !auth.supabase || !auth.user) return apiError(auth.error ?? "Unauthorized", auth.status);
  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return apiError("Invalid profile details", 422, parsed.error.flatten());

  try {
    const linked = await requestCrediSafeApi(auth.user.id, "/web/profile", {
      method: "PATCH",
      body: JSON.stringify(parsed.data),
    });
    if (linked.linked && linked.response) {
      const body = await linked.response.json().catch(() => ({}));
      if (!linked.response.ok) return apiError(body?.error?.message ?? "Could not update profile", linked.response.status);
      return apiSuccess({ id: auth.user.id, fullName: body.fullName, city: body.city });
    }
  } catch (error) {
    return apiError(error instanceof Error ? error.message : "Could not update profile", 503);
  }

  const { data, error } = await auth.supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, city: parsed.data.city })
    .eq("id", auth.user.id)
    .select("id,full_name,city")
    .single();

  if (error || !data) return apiError("Could not update profile", 500, error?.message);
  return apiSuccess(serializeProfile(data));
}
