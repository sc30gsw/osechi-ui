import { createHash, randomBytes } from "node:crypto";
import type { StartRequestEvent } from "@solidjs/vite-plugin";

const nonceBytes = 16;
const animationSyncStyle = "body {}";
const animationSyncStyleHash = createHash("sha256").update(animationSyncStyle).digest("base64");

export const policyHeader = "Content-Security-Policy";

const scriptPreload = /^<[^>]*>;\s*rel=preload;\s*as=script\b/;

export default async function giveEachPageAStyleNonce(
  event: StartRequestEvent,
  next: () => Promise<Response>,
): Promise<Response> {
  const nonce = randomBytes(nonceBytes).toString("base64");
  event.nonce = nonce;
  event.response.headers.set(
    policyHeader,
    `style-src 'self' 'nonce-${nonce}' 'sha256-${animationSyncStyleHash}'; style-src-attr 'unsafe-inline'`,
  );
  const response = await next();
  const links = response.headers.get("link");
  if (links !== null) {
    const kept = links.split(/,\s*(?=<)/).filter((link) => !scriptPreload.test(link));
    if (kept.length === 0) response.headers.delete("link");
    else response.headers.set("link", kept.join(", "));
  }
  return response;
}
