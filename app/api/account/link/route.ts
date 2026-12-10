import { randomUUID } from "node:crypto";
import { createWebLinkSignature } from "@/lib/server/webBridgeSignature";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { requestCrediSafeApi, unlinkCrediSafeAccount } from "@/lib/server/credisafeApi";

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

function csrfAllowed(request: Request) {
  const origin = request.headers.get("origin");
  return Boolean(origin && origin === new URL(request.url).origin);
}

export async function GET() {
  const auth = await requireUser();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error ?? "Authentication required." }, { status: auth.status });
  }

  try {
    const status = await requestCrediSafeApi(auth.user.id, "/web/status");
    const body = await status.response?.json().catch(() => ({}));
    if (!status.response?.ok) {
      return NextResponse.json(
        { error: body?.error?.message ?? "The account connection service is temporarily unavailable." },
        { status: status.response?.status ?? 503, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    return NextResponse.json(
      {
        linked: body.linked === true,
        linkedAt: body.linkedAt ?? null,
        importedVehicleCount: Number(body.importedVehicleCount ?? 0),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[account/link/status] unavailable", { name: error instanceof Error ? error.name : typeof error });
    return NextResponse.json(
      { error: "The account connection service is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}

export async function POST(request: Request) {
  if (!csrfAllowed(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const auth = await requireUser();
  if (auth.error || !auth.supabase || !auth.user) {
    return NextResponse.json({ error: auth.error ?? "Authentication required." }, { status: auth.status });
  }

  // Check the durable Neon mapping first. Reopening this page or signing in
  // again to the same website account never asks for Android credentials twice.
  try {
    const status = await requestCrediSafeApi(auth.user.id, "/web/status");
    const statusBody = await status.response?.json().catch(() => ({}));
    if (!status.response?.ok) {
      return NextResponse.json(
        { error: statusBody?.error?.message ?? "The account connection service is unavailable. No credentials are needed until the service recovers." },
        { status: status.response?.status ?? 503 },
      );
    }
    if (statusBody?.linked === true) {
      return NextResponse.json({
        linked: true,
        alreadyLinked: true,
        linkedAt: statusBody.linkedAt ?? null,
        message: "Your Android account is already connected. No reconnection is needed.",
      }, { headers: { "Cache-Control": "private, no-store" } });
    }
  } catch (error) {
    console.error("[account/link/check] unavailable", { name: error instanceof Error ? error.name : typeof error });
    return NextResponse.json({ error: "The account connection service is temporarily unavailable. Please retry later." }, { status: 503 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter valid Android account credentials.", details: parsed.error.flatten() }, { status: 422 });
  }

  const secret = process.env.CREDISAFE_WEB_LINK_SECRET ?? "";
  if (secret.length < 32) {
    return NextResponse.json({ error: "Account linking is not enabled on this deployment. Configure the secure website/API bridge first." }, { status: 503 });
  }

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
  let refreshToken: string | null = null;
  try {
    const loginResponse = await fetch(`${apiBaseUrl()}/v1/auth/session`, {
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
    refreshToken = typeof loginBody.refreshToken === "string" ? loginBody.refreshToken : null;
    if (!loginResponse.ok || !loginBody.accessToken || !refreshToken || !loginBody.userId) {
      if (refreshToken) {
        await fetch(`${apiBaseUrl()}/v1/auth/logout`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deviceId, refreshToken }),
          cache: "no-store",
        }).catch(() => undefined);
      }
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
    const linkResponse = await fetch(`${apiBaseUrl()}/v1/web/link`, {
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
        body: JSON.stringify({ deviceId, refreshToken }),
        cache: "no-store",
      }).catch(() => undefined);
      return NextResponse.json({ error: linkBody?.error?.message ?? "Account linking could not be completed." }, { status: linkResponse.status || 502 });
    }

    // The durable Neon mapping is now the authority. Revoke this temporary
    // device-bound login; later requests use HMAC + mapping, not a saved token.
    await fetch(`${apiBaseUrl()}/v1/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId, refreshToken }),
      cache: "no-store",
    }).catch(() => undefined);

    return NextResponse.json({
      linked: true,
      importedVehicleCount: Number(linkBody.importedVehicleCount ?? 0),
      message: "Your CrediSafe accounts are connected. The connection is saved to your account; sign-out and sign-in will not require relinking.",
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (refreshToken) {
      await fetch(`${apiBaseUrl()}/v1/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId, refreshToken }),
        cache: "no-store",
      }).catch(() => undefined);
    }
    console.error("[account/link] bridge unavailable", { name: error instanceof Error ? error.name : typeof error });
    return NextResponse.json({ error: "The CrediSafe account service is temporarily unavailable. Please retry later." }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  if (!csrfAllowed(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = await requireUser();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error ?? "Authentication required." }, { status: auth.status });
  }
  try {
    await unlinkCrediSafeAccount(auth.user.id);
    return NextResponse.json({ success: true, linked: false }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not disconnect the Android account." }, { status: 503 });
  }
}
