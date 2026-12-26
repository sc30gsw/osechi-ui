import { createHash, randomBytes } from "node:crypto";
import type { StartRequestEvent } from "@solidjs/vite-plugin";

const nonceBytes = 16;
const animationSyncStyle = "body {}";
const animationSyncStyleHash = createHash("sha256").update(animationSyncStyle).digest("base64");

export const policyHeader = "Content-Security-Policy";

export default function giveEachPageAStyleNonce(
  event: StartRequestEvent,
  next: () => Promise<Response>,
): Promise<Response> {
  const nonce = randomBytes(nonceBytes).toString("base64");
  event.nonce = nonce;
  event.response.headers.set(
    policyHeader,
    `style-src 'self' 'nonce-${nonce}' 'sha256-${animationSyncStyleHash}'; style-src-attr 'unsafe-inline'`,
  );
  return next();
}
