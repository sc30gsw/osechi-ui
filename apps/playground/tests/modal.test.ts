import { expect, inject, test } from "vite-plus/test";
import { inEveryEngine, openPage } from "#/tests/support/playground.ts";

const url = inject("playgroundUrl");

inEveryEngine((browser) => {
  test("a modal stays closed with scripts turned off", async () => {
    const { page, close } = await openPage(browser(), url, { javaScriptEnabled: false });

    expect(await page.locator("dialog").isVisible()).toBe(false);

    await close();
  });
});
