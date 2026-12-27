import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { pullTo } from "#/tests/support/pull.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { settled } from "#/tests/support/settled.ts";

const test = base.extend(showsOnly("../src/sections/DrawerSection.tsx"));

const component = "Drawer";

const sides = ["left", "right", "top", "bottom"] as const;

describe("a drawer in a freshly hydrated page", () => {
  test("opens at each side of the page, goes back when it is pulled a little and closes when it is pulled far", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "drawer", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "drawer");
    const dialog = inSection(page, "drawer-portal").locator("[role=dialog]");
    const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
    const place = () =>
      dialog.evaluate((node) => {
        const { left, top, right, bottom } = node.getBoundingClientRect();
        return {
          left: Math.round(left),
          top: Math.round(top),
          right: Math.round(innerWidth - right),
          bottom: Math.round(innerHeight - bottom),
        };
      });
    const readout = section.getByText(/^The app records the drawer as/);

    for (const side of sides) {
      await caption(browser, component, `At the ${side}: before (closed).`);
      await section.getByRole("button", { name: `Open at the ${side}`, exact: true }).click();
      await expect.poll(isOpen).toBe(true);
      await settled(page);
      const rests = await place();
      expect(rests[side], `the gap at the ${side}`).toBe(0);
      expect(await dialog.getAttribute("data-position")).toBe(side);
      await expect.poll(() => readout.textContent()).toBe("The app records the drawer as opened.");

      await caption(browser, component, `At the ${side}: before it is pulled (open).`);
      await pullTo(page, dialog, side, 40);
      await expect.poll(place).toEqual(rests);
      expect(await isOpen()).toBe(true);

      await caption(
        browser,
        component,
        `At the ${side}: after a little pull it went back, and a long one closes it.`,
      );
      await pullTo(page, dialog, side, 180);
      await expect.poll(isOpen).toBe(false);
      await expect.poll(() => readout.textContent()).toBe("The app records the drawer as closed.");
    }
  });

  test("scrolls a long list before it lets itself be pulled, and with its pull off stays under the mouse", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "drawer", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "drawer");
    const dialog = inSection(page, "drawer-portal").locator("[role=dialog]");
    const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
    const flip = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const open = async () => {
      await section.getByRole("button", { name: "Open at the bottom", exact: true }).click();
      await expect.poll(isOpen).toBe(true);
      await settled(page);
    };
    const list = dialog.locator(".osechi-Drawer-viewport");

    await flip("Long list");
    await open();
    await list.evaluate((node) => node.scrollTo(0, 200));
    await caption(
      browser,
      component,
      "Before: scrolled down, a pull leaves the Drawer where it is.",
    );
    await pullTo(page, dialog, "bottom", 180);
    expect(await isOpen()).toBe(true);
    await list.evaluate((node) => node.scrollTo(0, 0));
    await caption(browser, component, "After: at the top of the list, the same pull closes it.");
    await pullTo(page, dialog, "bottom", 180);
    await expect.poll(isOpen).toBe(false);

    await flip("Pull to close");
    await open();
    await caption(browser, component, "With Pull to close off, no pull moves it.");
    await pullTo(page, dialog, "bottom", 180);
    expect(await isOpen()).toBe(true);
    await page.keyboard.press("Escape");
    await expect.poll(isOpen).toBe(false);
  });
});
