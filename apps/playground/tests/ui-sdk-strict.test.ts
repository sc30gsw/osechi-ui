import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import { installedVp } from "../../../scripts/repository";
import {
  type RunningServer,
  startServer,
  viteOnAFreePort,
} from "../../../tests/support/server-process";
import { policyHeader } from "#/src/middleware.ts";

const appDirectory = join(import.meta.dirname, "..");

let server: RunningServer | undefined;

beforeAll(async () => {
  server = await startServer({
    directory: appDirectory,
    command: [installedVp, "dev", "--force", "--bypass-lock", ...viteOnAFreePort],
    environment: { NODE_ENV: "development" },
  });
});

afterAll(async () => {
  await server?.stop();
});

test("the development server's SSR markup carries Tabs and the style nonce before hydration", async () => {
  if (server === undefined) throw new Error("The development server did not start.");
  const response = await fetch(server.url);
  const html = await response.text();

  expect(response.headers.get(policyHeader)).toContain("style-src 'self' 'nonce-");
  expect(html).toContain('role="tab"');
  expect(html).toContain('aria-selected="true"');
  expect(html).toContain("nonce=");
});
