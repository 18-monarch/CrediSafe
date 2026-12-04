import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

export interface LinkedSessionCookiePayload {
  supabaseUserId: string;
  androidUserId: string;
  deviceId: string;
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: number;
}

const COOKIE_AAD = Buffer.from("credisafe_android_session:v1", "utf8");

function encryptionKey(secret: string) {
  if (secret.length < 32) {
    throw new Error("CREDISAFE_WEB_LINK_SECRET must contain at least 32 characters.");
  }
  // Domain-separated key derivation keeps cookie encryption isolated from
  // the HMAC request-signing operation that uses the same server secret.
  return createHmac("sha256", secret)
    .update("credisafe-linked-session-cookie-encryption:v1")
    .digest();
}

export function encodeLinkedSessionCookie(session: LinkedSessionCookiePayload, secret: string) {
  const key = encryptionKey(secret);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(COOKIE_AAD);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(session), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [
    "v1",
    iv.toString("base64url"),
    tag.toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(".");
}

export function decodeLinkedSessionCookie(value: string, secret: string): LinkedSessionCookiePayload | null {
  if (!secret || secret.length < 32 || value.length > 8192) return null;
  const [version, ivValue, tagValue, ciphertextValue, ...extra] = value.split(".");
  if (
    version !== "v1" ||
    !ivValue ||
    !tagValue ||
    !ciphertextValue ||
    extra.length > 0
  ) return null;

  try {
    const iv = Buffer.from(ivValue, "base64url");
    const tag = Buffer.from(tagValue, "base64url");
    const ciphertext = Buffer.from(ciphertextValue, "base64url");
    if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0 || ciphertext.length > 6144) {
      return null;
    }

    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(secret), iv);
    decipher.setAAD(COOKIE_AAD);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
    const session = JSON.parse(plaintext) as Partial<LinkedSessionCookiePayload>;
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
    // Wrong key, altered IV/tag/ciphertext, or malformed plaintext all fail closed.
    return null;
  }
}
