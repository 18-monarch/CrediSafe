import assert from "node:assert/strict";
import test from "node:test";
import { createWebLinkSignature, createWebRequestSignature } from "../lib/server/webBridgeSignature";

const input = {
  secret: "cred-safe-test-secret-that-is-at-least-thirty-two-characters",
  subject: "20000000-0000-4000-8000-000000000001",
  timestamp: "1800000000",
  nonce: "30000000-0000-4000-8000-000000000001",
  body: {
    profile: { fullName: "Example Driver", city: "Vadodara" },
    vehicles: [{ id: "10000000-0000-4000-8000-000000000001", registrationNumber: "GJ01AB1234" }],
  },
};

test("website account-link signature uses the same canonical request fields", () => {
  const viaLink = createWebLinkSignature(input);
  const viaGeneric = createWebRequestSignature({
    ...input,
    method: "POST",
    path: "/v1/web/link",
  });
  assert.equal(viaLink, viaGeneric);
  assert.match(viaLink, /^[a-f0-9]{64}$/);
});

test("website HMAC binds method, path, subject, nonce and payload", () => {
  const expected = createWebRequestSignature({
    ...input,
    method: "GET",
    path: "/v1/web/me",
    body: {},
  });
  assert.notEqual(expected, createWebRequestSignature({ ...input, method: "POST", path: "/v1/web/me", body: {} }));
  assert.notEqual(expected, createWebRequestSignature({ ...input, method: "GET", path: "/v1/web/profile", body: {} }));
  assert.notEqual(expected, createWebRequestSignature({ ...input, subject: "40000000-0000-4000-8000-000000000001", method: "GET", path: "/v1/web/me", body: {} }));
  assert.notEqual(expected, createWebRequestSignature({ ...input, nonce: "50000000-0000-4000-8000-000000000001", method: "GET", path: "/v1/web/me", body: {} }));
  assert.notEqual(expected, createWebRequestSignature({ ...input, body: { changed: true }, method: "GET", path: "/v1/web/me" }));
  const durableStatus = createWebRequestSignature({ ...input, method: "GET", path: "/v1/web/status", body: {} });
  assert.notEqual(expected, durableStatus);
  assert.notEqual(
    durableStatus,
    createWebRequestSignature({ ...input, method: "DELETE", path: "/v1/web/link", body: {} }),
  );
});
