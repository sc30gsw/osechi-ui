import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import { hydratedMark } from "#/src/hydrated-mark.ts";

const clientScript = "**/assets/**/*.js";

export async function holdTheScriptBack(page: Page, fromTheServer: Locator) {
  const isHydrated = () =>
    page.evaluate((mark) => document.documentElement.hasAttribute(mark), hydratedMark);
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(clientScript, async (route) => {
    await released;
    await route.continue();
  });
  await page.reload({ waitUntil: "commit" });
  await fromTheServer.waitFor();
  return {
    run: async () => {
      expect(await isHydrated()).toBe(false);
      release();
      await expect.poll(isHydrated).toBe(true);
    },
    stop: () => page.unroute(clientScript),
  };
}
