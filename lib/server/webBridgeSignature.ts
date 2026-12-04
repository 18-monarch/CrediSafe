import { createHash, createHmac } from "node:crypto";

export interface WebBridgeSignatureInput {
  secret: string;
  subject: string;
  timestamp: string;
  nonce: string;
  method: string;
  path: string;
  body: unknown;
}

export function createWebRequestSignature(input: WebBridgeSignatureInput): string {
  const digest = createHash("sha256").update(JSON.stringify(input.body ?? {})).digest("hex");
  const canonical = [
    input.method.toUpperCase(),
    input.path,
    input.subject,
    input.timestamp,
    input.nonce,
    digest,
  ].join("\n");
  return createHmac("sha256", input.secret).update(canonical).digest("hex");
}

export function createWebLinkSignature(input: Omit<WebBridgeSignatureInput, "method" | "path">): string {
  return createWebRequestSignature({
    ...input,
    method: "POST",
    path: "/v1/web/link",
  });
}
