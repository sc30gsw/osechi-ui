import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { pullTo } from "#/tests/support/pull.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { settled } from "#/tests/support/settled.ts";

const test = base.extend(showsOnly("../src/sections/DrawerPartsSection.tsx"));

const component = "Drawer.Root";

describe("a drawer built from its parts in a freshly hydrated page", () => {
  test("opens at half the page, is pulled up to the whole of it and back, and closes past the half", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "drawer-parts", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "drawer-parts");
    const portal = inSection(page, "drawer-parts-portal");
    const dialog = portal.getByRole("dialog", { name: "Route", exact: true });
    const content = portal.locator("[role=dialog]");
    const isOpen = () => content.evaluate((node) => node.matches(":popover-open"));
    const shown = () =>
      content.evaluate((node) =>
        Math.round(((innerHeight - node.getBoundingClientRect().top) / innerHeight) * 100),
      );
    const readout = section.getByText(/^The app records the route as/);
    const half = await page.evaluate(() => innerHeight * 0.42);

    await caption(browser, component, "押す前：閉じている。");
    await section.getByRole("button", { name: "Show the route", exact: true }).click();
    await expect.poll(isOpen).toBe(true);
    await settled(page);
    await caption(browser, component, "引く前：ページの半分の高さで開いている。");
    await expect.poll(shown).toBe(50);
    await expect
      .poll(() => readout.textContent())
      .toBe("The app records the route as opened at 0.5.");

    await pullTo(page, dialog, "top", half);
    await caption(browser, component, "上へ引いた後：大きい高さで止まる。");
    await expect.poll(shown).toBe(92);
    await expect
      .poll(() => readout.textContent())
      .toBe("The app records the route as opened at 0.92.");

    await pullTo(page, dialog, "bottom", half);
    await caption(browser, component, "下へ引いた後：ページの半分の高さに戻る。");
    await expect.poll(shown).toBe(50);

    await pullTo(page, dialog, "bottom", half * 0.45);
    await caption(browser, component, "半分の高さから下へ引いた後：閉じる。");
    await expect.poll(isOpen).toBe(false);
    await expect.poll(() => readout.textContent()).toBe("The app records the route as closed.");
  });
});
