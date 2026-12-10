import { randomUUID } from "node:crypto";
import { createWebRequestSignature } from "@/lib/server/webBridgeSignature";

const DEFAULT_API_URL = "https://credisafeandroid.onrender.com";

function apiBaseUrl() {
  const value = (process.env.CREDISAFE_API_URL ?? DEFAULT_API_URL).trim().replace(/\\/+$/, "");
  const parsed = new URL(value);
  if (parsed.protocol !== "https:" && process.env.NODE_ENV === "production") {
    throw new Error("CREDISAFE_API_URL must use HTTPS in production.");
  }
  return value;
}

function signedWebHeaders(
  subject: string,
  method: string,
  path: string,
  body: unknown,
  init?: HeadersInit,
) {
  const headers = new Headers(init);
  const secret = process.env.CREDISAFE_WEB_LINK_SECRET ?? "";
  if (secret.length < 32) {
    throw new Error("The secure CrediSafe website/API bridge is not configured.");
  }

  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonce = randomUUID();
  const signature = createWebRequestSignature({
    secret,
    subject,
    timestamp,
    nonce,
    method,
    path,
    body,
  });

  headers.set("X-CrediSafe-Web-Subject", subject);
  headers.set("X-CrediSafe-Web-Timestamp", timestamp);
  headers.set("X-CrediSafe-Web-Nonce", nonce);
  headers.set("X-CrediSafe-Web-Signature", signature);
  if (body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return headers;
}

/**
 * Calls the Android API using a per-request HMAC assertion and the durable
 * website-subject -> Android-user mapping in Neon. No Android bearer/refresh
 * token or browser cookie is required after the initial explicit link.
 */
export async function requestCrediSafeApi(
  supabaseUserId: string,
  path: string,
  init: RequestInit = {},
): Promise<{ linked: boolean; response: Response | null }> {
  const method = (init.method ?? "GET").toUpperCase();
  let body: unknown = {};
  if (init.body !== undefined && init.body !== null) {
    try {
      body = typeof init.body === "string" ? JSON.parse(init.body) : {};
    } catch {
      throw new Error("CrediSafe API request body is not valid JSON.");
    }
  }

  const fullPath = `/v1${path}`;
  const response = await fetch(`${apiBaseUrl()}${fullPath}`, {
    ...init,
    method,
    headers: signedWebHeaders(supabaseUserId, method, fullPath, body, init.headers),
    cache: "no-store",
  });

  const preview = await response.clone().json().catch(() => ({}));
  const code = preview?.error?.code;
  const linked = !(response.status === 409 && code === "website_account_not_linked");
  return { linked, response };
}

/** Explicitly revokes the durable mapping. Normal website sign-out never calls this. */
export async function unlinkCrediSafeAccount(supabaseUserId: string) {
  const result = await requestCrediSafeApi(supabaseUserId, "/web/link", {
    method: "DELETE",
    body: "{}",
  });
  if (!result.response?.ok) {
    const body = await result.response?.json().catch(() => ({}));
    throw new Error(body?.error?.message ?? "The Android account could not be disconnected.");
  }
  return result.response.json();
}
