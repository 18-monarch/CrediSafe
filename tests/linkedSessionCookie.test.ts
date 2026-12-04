import assert from "node:assert/strict";
import test from "node:test";
import { decodeLinkedSessionCookie, encodeLinkedSessionCookie } from "../lib/server/linkedSessionCookie";

const secret = "test-secret-for-linked-cookie-with-at-least-32-chars";
const session = {
  supabaseUserId: "20000000-0000-4000-8000-000000000001",
  androidUserId: "30000000-0000-4000-8000-000000000001",
  deviceId: "40000000-0000-4000-8000-000000000001",
  accessToken: "access-token",
  refreshToken: "refresh-token",
  accessExpiresAt: 1_800_000_000_000,
};

test("linked Android session cookie encrypts and round-trips the complete session", () => {
  const encoded = encodeLinkedSessionCookie(session, secret);
  assert.equal(encoded.startsWith("v1."), true);
  assert.equal(encoded.includes("access-token"), false);
  assert.equal(encoded.includes("refresh-token"), false);
  assert.deepEqual(decodeLinkedSessionCookie(encoded, secret), session);
});

test("linked Android session cookie rejects tampering and the wrong server secret", () => {
  const encoded = encodeLinkedSessionCookie(session, secret);
  const segments = encoded.split(".");
  const cipherText = segments[3];
  const changedCipherText = `${cipherText[0] === "a" ? "b" : "a"}${cipherText.slice(1)}`;
  const modified = [...segments.slice(0, 3), changedCipherText].join(".");
  assert.equal(decodeLinkedSessionCookie(modified, secret), null);
  assert.equal(decodeLinkedSessionCookie(encoded, "wrong-secret-with-at-least-32-characters"), null);
});

test("linked Android session cookie requires a strong secret and valid envelope", () => {
  assert.throws(() => encodeLinkedSessionCookie(session, "short"));
  assert.equal(decodeLinkedSessionCookie("not-a-cookie", secret), null);
  assert.equal(decodeLinkedSessionCookie(encodeLinkedSessionCookie(session, secret), ""), null);
});
