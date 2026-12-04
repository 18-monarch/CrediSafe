import { createHmac, timingSafeEqual } from "node:crypto";

export interface LinkedSessionCookiePayload {
  supabaseUserId: string;
  androidUserId: string;
  deviceId: string;
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: number;
}

function digest(payload: string, secret: string) {
  if (secret.length < 32) throw new Error("CREDISAFE_WEB_LINK_SECRET must contain at least 32 characters.");
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function encodeLinkedSessionCookie(session: LinkedSessionCookiePayload, secret: string) {
  const payload = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  return `${payload}.${digest(payload, secret)}`;
}

export function decodeLinkedSessionCookie(value: string, secret: string): LinkedSessionCookiePayload | null {
  if (!secret || secret.length < 32 || value.length > 8192) return null;
  const separator = value.lastIndexOf(".");
  if (separator <= 0) return null;

  const payload = value.slice(0, separator);
  const signature = value.slice(separator + 1);
  if (!/^[a-f0-9]{64}$/i.test(signature)) return null;

  const expected = Buffer.from(digest(payload, secret), "hex");
  const received = Buffer.from(signature, "hex");
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<LinkedSessionCookiePayload>;
    if (
      typeof session.supabaseUserId !== "string" ||
      typeof session.androidUserId !== "string" ||
      typeof session.deviceId !== "string" ||
      typeof session.accessToken !== "string" ||
      typeof session.refreshToken !== "string" ||
      typeof session.accessExpiresAt !== "number" ||
      !Number.isFinite(session.accessExpiresAt)
    ) return null;
    return session as LinkedSessionCookiePayload;
  } catch {
    return null;
  }
}
