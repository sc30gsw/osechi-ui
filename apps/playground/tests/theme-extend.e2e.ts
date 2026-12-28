import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ThemeExtendSection.tsx"));

const component = "The theme's extend";

describe("looks and sizes the app adds through its theme, in a freshly hydrated page", () => {
  test("a look and a size of the app's own change only the buttons that ask for them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "theme-extend", component);
    const page = playwrightPage(hydrated);
    const button = (name: string) =>
      inSection(page, "theme-extend").getByRole("button", { name, exact: true });
    const lookOf = (name: string) =>
      button(name).evaluate((root) => ({
        background: getComputedStyle(root).backgroundColor,
        height: Math.round(root.getBoundingClientRect().height * 100) / 100,
      }));

    for (const [plain, danger, both] of [
      ["Keep the order", "Cancel the order", "Delete the account"],
      ["Keep the item", "Remove the item", "Remove every item"],
    ] as const) {
      const kept = await lookOf(plain);
      const own = await lookOf(danger);
      await caption(browser, component, `${plain}: before, the look and size of the library.`);
      await caption(browser, component, `${danger}: after, red, and the size has not changed.`);
      expect(own.background).not.toBe(kept.background);
      expect(own.height).toBe(kept.height);
      await caption(browser, component, `${both}: the red look and the xxl size, 64 px high.`);
      expect(await lookOf(both)).toEqual({ background: own.background, height: 64 });
    }
    for (const name of ["Cancel the order", "Remove the item"]) {
      const resting = await lookOf(name);
      await button(name).hover();
      await expect.poll(async () => (await lookOf(name)).background).not.toBe(resting.background);
      await caption(browser, component, `Pointer over ${name}: its own hover colour.`);
    }
  });
});
