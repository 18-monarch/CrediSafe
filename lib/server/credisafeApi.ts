import { createHash, createHmac, randomUUID } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "credisafe_android_session";
const DEFAULT_API_URL = "https://credisafeandroid.onrender.com";

export interface LinkedAndroidSession {
  supabaseUserId: string;
  androidUserId: string;
  deviceId: string;
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: number;
}

function apiBaseUrl() {
  const value = (process.env.CREDISAFE_API_URL ?? DEFAULT_API_URL).trim().replace(/\/+$/, "");
  const parsed = new URL(value);
  if (parsed.protocol !== "https:" && process.env.NODE_ENV === "production") {
    throw new Error("CREDISAFE_API_URL must use HTTPS in production.");
  }
  return value;
}

function encodeSession(session: LinkedAndroidSession) {
  return Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
}

function decodeSession(value: string): LinkedAndroidSession | null {
  try {
    const parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as Partial<LinkedAndroidSession>;
    if (
      typeof parsed.supabaseUserId !== "string" ||
      typeof parsed.androidUserId !== "string" ||
      typeof parsed.deviceId !== "string" ||
      typeof parsed.accessToken !== "string" ||
      typeof parsed.refreshToken !== "string" ||
      typeof parsed.accessExpiresAt !== "number"
    ) return null;
    return parsed as LinkedAndroidSession;
  } catch {
    return null;
  }
}

export async function saveLinkedAndroidSession(session: LinkedAndroidSession) {
  const store = await cookies();
  store.set(COOKIE_NAME, encodeSession(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearLinkedAndroidSession() {
  const store = await cookies();
  store.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function readLinkedAndroidSession(expectedSupabaseUserId: string) {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  const session = decodeSession(raw);
  if (!session || session.supabaseUserId !== expectedSupabaseUserId) return null;
  return session;
}

async function refreshLinkedSession(session: LinkedAndroidSession) {
  const response = await fetch(`${apiBaseUrl()}/v1/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ deviceId: session.deviceId, refreshToken: session.refreshToken }),
    cache: "no-store",
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.accessToken || !body.refreshToken) {
    await clearLinkedAndroidSession();
    throw new Error("Your linked Android session expired. Reconnect your CrediSafe account.");
  }
  const refreshed: LinkedAndroidSession = {
    ...session,
    androidUserId: String(body.userId ?? session.androidUserId),
    accessToken: String(body.accessToken),
    refreshToken: String(body.refreshToken),
    accessExpiresAt: Date.now() + Number(body.expiresIn ?? 0) * 1000 - 30_000,
  };
  if (refreshed.androidUserId !== session.androidUserId) {
    await clearLinkedAndroidSession();
    throw new Error("The linked Android account changed. Reconnect your CrediSafe account.");
  }
  await saveLinkedAndroidSession(refreshed);
  return refreshed;
}

function signedWebHeaders(
  headersInit: HeadersInit | undefined,
  session: LinkedAndroidSession,
  method: string,
  path: string,
  body: unknown,
) {
  const headers = new Headers(headersInit);
  headers.set("Authorization", `Bearer ${session.accessToken}`);
  headers.set("X-CrediSafe-Web-Subject", session.supabaseUserId);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonce = randomUUID();
  const digest = createHash("sha256").update(JSON.stringify(body ?? {})).digest("hex");
  const canonical = [method.toUpperCase(), path, session.supabaseUserId, timestamp, nonce, digest].join("\n");
  const secret = process.env.CREDISAFE_WEB_LINK_SECRET ?? "";
  if (secret.length < 32) throw new Error("The secure CrediSafe website/API bridge is not configured.");
  const signature = createHmac("sha256", secret).update(canonical).digest("hex");
  headers.set("X-CrediSafe-Web-Timestamp", timestamp);
  headers.set("X-CrediSafe-Web-Nonce", nonce);
  headers.set("X-CrediSafe-Web-Signature", signature);
  if (body !== undefined && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  return headers;
}

export async function requestCrediSafeApi(
  supabaseUserId: string,
  path: string,
  init: RequestInit = {},
): Promise<{ linked: boolean; response: Response | null }> {
  let session = await readLinkedAndroidSession(supabaseUserId);
  if (!session) return { linked: false, response: null };

  if (session.accessExpiresAt <= Date.now() + 60_000) {
    session = await refreshLinkedSession(session);
  }

  const method = (init.method ?? "GET").toUpperCase();
  const body = init.body ? JSON.parse(String(init.body)) : {};
  const fullPath = `/v1${path}`;
  const send = (tokenSession: LinkedAndroidSession) => fetch(`${apiBaseUrl()}${fullPath}`, {
    ...init,
    headers: signedWebHeaders(init.headers, tokenSession, method, fullPath, body),
    cache: "no-store",
  });

  let response = await send(session);
  if (response.status === 401) {
    session = await refreshLinkedSession(session);
    response = await send(session);
  }
  return { linked: true, response };
}


export async function revokeLinkedAndroidSession(expectedSupabaseUserId: string) {
  const session = await readLinkedAndroidSession(expectedSupabaseUserId);
  try {
    if (session) {
      await fetch(`${apiBaseUrl()}/v1/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId: session.deviceId,
          refreshToken: session.refreshToken,
        }),
        cache: "no-store",
      });
    }
  } finally {
    await clearLinkedAndroidSession();
  }
}
