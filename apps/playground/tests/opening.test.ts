import { createServer } from "node:http";
import { setTimeout } from "node:timers/promises";
import { expect, test } from "vite-plus/test";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { opened } from "#/tests/support/opening.ts";
import { inEveryEngine } from "#/tests/support/playground.ts";

const beforeTheRoot = `<!doctype html><!--${" ".repeat(4096)}-->`;
const fromTheRoot = `<html ${hydratedMark}><head><title>Late</title></head><body></body></html>`;

async function aPageWhoseRootArrivesLate() {
  const server = createServer(async (_request, response) => {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.write(beforeTheRoot);
    await setTimeout(500);
    response.end(fromTheRoot);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("the server has no port");
  return {
    url: `http://127.0.0.1:${address.port}/`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

inEveryEngine((browser) => {
  test("a page whose <html> has not arrived yet is waited for until it is hydrated", async () => {
    const context = await browser().newContext();
    const late = await aPageWhoseRootArrivesLate();
    try {
      const page = await context.newPage();
      await opened(page, late.url, "hydrated");
      expect(await page.title()).toBe("Late");
    } finally {
      await context.close();
      await late.close();
    }
  });
});
