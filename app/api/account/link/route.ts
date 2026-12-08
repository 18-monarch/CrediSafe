import { randomUUID } from "node:crypto";
import { createWebLinkSignature } from "@/lib/server/webBridgeSignature";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { clearLinkedAndroidSession, readLinkedAndroidSession, requestCrediSafeApi, revokeLinkedAndroidSession, saveLinkedAndroidSession, type LinkedAndroidSession } from "@/lib/server/credisafeApi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72),
  displayName: z.string().trim().min(2).max(80).optional().or(z.literal("")),
});

function apiBaseUrl() {
  const value = (process.env.CREDISAFE_API_URL ?? "https://credisafeandroid.onrender.com").trim().replace(/\/+$/, "");
  const parsed = new URL(value);
  if (process.env.NODE_ENV === "production" && parsed.protocol !== "https:") {
    throw new Error("CREDISAFE_API_URL must use HTTPS in production.");
  }
  return value;
}


export async function GET() {
  const auth = await requireUser();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error ?? "Authentication required." }, { status: auth.status });
  }

  // This reads only the signed, httpOnly bridge cookie. It does not claim that
  // the Android API is reachable; /api/mvp is responsible for live sync status.
  const session = await readLinkedAndroidSession(auth.user.id);
  return NextResponse.json(
    { linked: Boolean(session) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const auth = await requireUser();
  if (auth.error || !auth.supabase || !auth.user) {
    return NextResponse.json({ error: auth.error ?? "Authentication required." }, { status: auth.status });
  }

  // If this website account already has a working Android link, keep it.
  // Never ask for Android credentials again just because the user revisited
  // the connect screen or signed out of the website account.
  try {
    const existing = await requestCrediSafeApi(auth.user.id, "/web/me");
    if (existing.linked && existing.response?.ok) {
      return NextResponse.json({
        linked: true,
        alreadyLinked: true,
        message: "Your Android account is already connected. No reconnection is needed.",
      }, { headers: { "Cache-Control": "private, no-store" } });
    }
  } catch {
    // A temporary API outage should not destroy the saved link. If the user
    // explicitly submits credentials, continue through the recovery flow.
  }

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter valid Android account credentials.", details: parsed.error.flatten() }, { status: 422 });
  }

  const secret = process.env.CREDISAFE_WEB_LINK_SECRET ?? "";
  if (!secret || secret.length < 32) {
    return NextResponse.json({ error: "Account linking is not enabled on this deployment. Configure the secure website/API bridge first." }, { status: 503 });
  }

  try {
    const profileResult = await auth.supabase
      .from("profiles")
      .select("full_name,city")
      .eq("id", auth.user.id)
      .maybeSingle();
    if (profileResult.error || !profileResult.data) {
      return NextResponse.json({ error: "Your website profile could not be loaded for migration." }, { status: 409 });
    }

    const vehiclesResult = await auth.supabase
      .from("vehicles")
      .select("id,registration_number,make_model,vehicle_type,is_primary")
      .eq("user_id", auth.user.id)
      .order("is_primary", { ascending: false })
      .order("created_at", { ascending: true });
    if (vehiclesResult.error || (vehiclesResult.data?.length ?? 0) > 20) {
      return NextResponse.json({ error: "Vehicle data could not be reconciled safely. Resolve duplicate or excess vehicle records first." }, { status: 409 });
    }

    const deviceId = randomUUID();
    const loginResponse = await fetch(`${apiBaseUrl().replace(/\/+$/, "")}/v1/auth/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deviceId,
        email: parsed.data.email,
        password: parsed.data.password,
        name: parsed.data.displayName?.trim() || undefined,
      }),
      cache: "no-store",
    });
    const loginBody = await loginResponse.json().catch(() => ({}));
    if (!loginResponse.ok || !loginBody.accessToken || !loginBody.refreshToken || !loginBody.userId) {
      const message = loginBody?.error?.message ?? "Android account authentication failed.";
      return NextResponse.json({ error: message }, { status: loginResponse.status || 502 });
    }

    const body = {
      profile: {
        fullName: profileResult.data.full_name,
        city: profileResult.data.city,
      },
      vehicles: (vehiclesResult.data ?? []).map(vehicle => ({
        id: vehicle.id,
        registrationNumber: vehicle.registration_number,
        makeModel: vehicle.make_model,
        vehicleType: vehicle.vehicle_type,
        isPrimary: vehicle.is_primary,
      })),
    };
    const timestamp = String(Math.floor(Date.now() / 1000));
    const nonce = randomUUID();
    const proof = createWebLinkSignature({
      secret,
      subject: auth.user.id,
      timestamp,
      nonce,
      body,
    });
    const linkResponse = await fetch(`${apiBaseUrl().replace(/\/+$/, "")}/v1/web/link`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${loginBody.accessToken}`,
        "X-CrediSafe-Web-Subject": auth.user.id,
        "X-CrediSafe-Web-Timestamp": timestamp,
        "X-CrediSafe-Web-Nonce": nonce,
        "X-CrediSafe-Web-Signature": proof,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const linkBody = await linkResponse.json().catch(() => ({}));
    if (!linkResponse.ok || !linkBody.linked) {
      await fetch(`${apiBaseUrl()}/v1/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId, refreshToken: loginBody.refreshToken }),
        cache: "no-store",
      }).catch(() => undefined);
      return NextResponse.json({ error: linkBody?.error?.message ?? "Account linking could not be completed." }, { status: linkResponse.status || 502 });
    }

    const session: LinkedAndroidSession = {
      supabaseUserId: auth.user.id,
      androidUserId: String(loginBody.userId),
      deviceId,
      accessToken: String(loginBody.accessToken),
      refreshToken: String(loginBody.refreshToken),
      accessExpiresAt: Date.now() + Number(loginBody.expiresIn ?? 43_200) * 1000 - 30_000,
    };
    await saveLinkedAndroidSession(session);

    return NextResponse.json({
      linked: true,
      importedVehicleCount: Number(linkBody.importedVehicleCount ?? 0),
      message: "Your website and Android CrediSafe accounts are now linked. Verified driving progress is read from Android's authoritative server ledger.",
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    // Do not log credentials, tokens, account email or request payload.
    console.error("[account/link] bridge unavailable", { name: error instanceof Error ? error.name : typeof error });
    return NextResponse.json({ error: "The CrediSafe account service is temporarily unavailable. Please retry later." }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = await requireUser();
  if (auth.user) {
    await revokeLinkedAndroidSession(auth.user.id).catch(() => clearLinkedAndroidSession());
  } else {
    await clearLinkedAndroidSession();
  }
  return NextResponse.json({ success: true }, { headers: { "Cache-Control": "private, no-store" } });
}
