import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import { linkTabList, lookPanelOf, tabsLooksNames } from "#/src/sections/tabs-looks-setups.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/TabsLooksSection.tsx"));

const { first, second, third } = tabsLooksNames;

describe("the Tabs looks section in a freshly hydrated page", () => {
  test("with keepMountedMode display-none a hidden panel keeps its content and is hidden by its style, and the panel a click selects is shown", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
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
  });

  for (const [how, choose] of [
    ["a press", (tab: Locator) => tab.click()],
    ["the End key", (tab: Locator) => tab.press("End")],
  ] as const) {
    test(`${how} on a tab that is a link selects it and follows its address`, async ({
      hydrated,
    }) => {
      const page = playwrightPage(hydrated);
      const section = inSection(page, "tabs-looks");
      const tabs = section.getByRole("tablist", { name: linkTabList, exact: true });
      const link = tabs.getByRole("tab", { name: third, exact: true });

      await choose(how === "a press" ? link : tabs.getByRole("tab", { name: second, exact: true }));

      await expect.poll(() => link.getAttribute("aria-selected")).toBe("true");
      await expect.poll(() => new URL(page.url()).hash).toBe("#tabs-link");
      expect(
        await section.getByText(lookPanelOf(linkTabList, third), { exact: true }).isVisible(),
      ).toBe(true);
    });
  }

  test("in a list of the default keepMountedMode, a hidden panel keeps its content with no style of its own", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const panel = page.getByText(lookPanelOf("Default variant", second), { exact: true });

    expect(await panel.count()).toBe(1);
    expect(await panel.isVisible()).toBe(false);
    expect(await panel.evaluate((node) => node.style.display)).toBe("");
  });
});
