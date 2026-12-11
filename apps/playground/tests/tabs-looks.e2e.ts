import { describe } from "@e2e-dev/web";
import { type App, expect } from "e2e";
import { lookPanelOf, tabsLooksNames } from "#/src/sections/tabs-looks-setups.ts";
import { playwrightBrowser } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { openPage } from "#/tests/support/playground.ts";

function playgroundUrl(app: App): string {
  if (app.baseUrl === undefined) throw new Error("the playground target has no base URL");
  return `${app.baseUrl}/`;
}

const { first, second } = tabsLooksNames;

describe("the Tabs looks section in a freshly hydrated page", () => {
  test("with keepMountedMode display-none a hidden panel keeps its content and is hidden by its style, and the panel a click selects is shown", async ({
    app,
    browser,
  }) => {
    const { page, close } = await openPage(playwrightBrowser(browser), playgroundUrl(app));
    try {
      const list = "Hidden by display none";
      const panel = (tab: string) => page.getByText(lookPanelOf(list, tab), { exact: true });
      const inline = (tab: string) => panel(tab).evaluate((node) => node.style.display);

      expect(await inline(first)).toBe("");
      expect(await inline(second)).toBe("none");
      expect(await panel(second).isVisible()).toBe(false);

      await page
        .getByRole("tablist", { name: list, exact: true })
        .getByRole("tab", { name: second })
        .click();

      await expect.poll(() => inline(second)).toBe("");
      await expect.poll(() => panel(second).isVisible()).toBe(true);
      expect(await inline(first)).toBe("none");
      expect(await panel(first).count()).toBe(1);
    } finally {
      await close();
    }
  });

  test("in a list of the default keepMountedMode, a hidden panel keeps its content with no style of its own", async ({
    app,
    browser,
  }) => {
    const { page, close } = await openPage(playwrightBrowser(browser), playgroundUrl(app));
    try {
      const panel = page.getByText(lookPanelOf("Default variant", second), { exact: true });

      expect(await panel.count()).toBe(1);
      expect(await panel.isVisible()).toBe(false);
      expect(await panel.evaluate((node) => node.style.display)).toBe("");
    } finally {
      await close();
    }
  });
});
