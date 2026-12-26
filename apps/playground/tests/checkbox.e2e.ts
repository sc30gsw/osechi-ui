import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import {
  checkboxNames,
  checkboxSectionId,
  type checkboxToggles,
} from "#/src/sections/checkbox-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/CheckboxSection.tsx"));

const component = "Checkbox";

function partsOf(page: Page) {
  const section = inSection(page, checkboxSectionId);
  const box = (name: string) => section.getByRole("checkbox", { name, exact: true });
  return {
    box,
    reset: section.getByRole("button", { name: "Bring the first ticks back", exact: true }),
    pressAndShowTheBox: async (name: (typeof checkboxToggles)[number]) => {
      await section.getByRole("button", { name, exact: true }).click();
      await box(checkboxNames.live).evaluate((node) => node.scrollIntoView({ block: "center" }));
    },
    text: (name: "Asked for" | "Chosen") =>
      section.getByRole("status", { name, exact: true }).textContent(),
    message: (text: string) => section.getByText(text, { exact: true }),
  };
}

describe("the checkboxes of the playground", () => {
  test("a tick reaches the app and stays only when the app takes it, and each button after the boxes changes the box", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, checkboxSectionId, component);
    const { box, pressAndShowTheBox, text, message } = partsOf(playwrightPage(hydrated));
    const live = box(checkboxNames.live);
    const read = (property: string) =>
      live.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
    const place = async () =>
      ((await live.boundingBox())?.x ?? 0) -
      ((await message(checkboxNames.live).boundingBox())?.x ?? 0);

    await caption(browser, component, "Tick: before. The box is empty.");
    await live.click();
    await expect.poll(() => text("Asked for")).toBe("ticked");
    expect(await live.isChecked()).toBe(true);
    await caption(browser, component, "Tick: after. The app took the tick, and it stays.");

    await pressAndShowTheBox("Refuse the tick");
    await live.click();
    await expect.poll(() => text("Asked for")).toBe("not ticked");
    await expect.poll(() => live.isChecked()).toBe(true);
    await caption(
      browser,
      component,
      "Refuse: the app was asked to untick it, and the tick stays.",
    );
    await pressAndShowTheBox("Refuse the tick");

    await pressAndShowTheBox("Tick it partly");
    await expect
      .poll(() => live.evaluate((element) => (element as HTMLInputElement).indeterminate))
      .toBe(true);
    await caption(browser, component, "Partly ticked: a dash takes the place of the tick.");
    await pressAndShowTheBox("Tick it partly");

    await pressAndShowTheBox("Make it read-only");
    await live.click();
    expect(await live.isChecked()).toBe(true);
    await caption(browser, component, "Read-only: a press changes nothing.");
    await pressAndShowTheBox("Make it read-only");

    await pressAndShowTheBox("Turn it off");
    await expect.poll(() => live.isDisabled()).toBe(true);
    await caption(browser, component, "Disabled: the box and its label are half as strong.");
    await pressAndShowTheBox("Turn it off");

    await pressAndShowTheBox("Show its error");
    await expect.poll(() => live.getAttribute("aria-invalid")).toBe("true");
    expect(await message("We need an address first").isVisible()).toBe(true);
    await caption(browser, component, "Error: a red line and a message show.");
    await pressAndShowTheBox("Show its error");

    expect(await place()).toBeLessThan(0);
    await pressAndShowTheBox("Put its label at the left");
    await expect.poll(place).toBeGreaterThan(0);
    await caption(browser, component, "Label: it now stands before the box.");
    await pressAndShowTheBox("Put its label at the left");

    const ground = await read("background-color");
    await pressAndShowTheBox("Outline it");
    await expect.poll(() => read("background-color")).not.toBe(ground);
    await caption(browser, component, "Outline: only the line and the tick have the colour.");
    await pressAndShowTheBox("Outline it");

    const small = Number.parseFloat(await read("width"));
    await pressAndShowTheBox("Enlarge it");
    await expect.poll(async () => Number.parseFloat(await read("width"))).toBeGreaterThan(small);
    await caption(browser, component, "Size: the box went from sm to xl.");
    await pressAndShowTheBox("Enlarge it");
  });

  test("a group keeps the order of the presses and stops at its limit, a card toggles, and a form reset brings back the box's own tick alone", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, checkboxSectionId, component);
    const { box, reset, pressAndShowTheBox, text } = partsOf(playwrightPage(hydrated));

    await caption(browser, component, "Group: before. Osaka is chosen.");
    await box("Tokyo").click();
    await expect.poll(() => text("Chosen")).toBe("Osaka, Tokyo");
    await pressAndShowTheBox("Take two cities at most");
    await expect.poll(() => box("Kyoto").isDisabled()).toBe(true);
    await caption(browser, component, "Limit: two are chosen, so Kyoto cannot be ticked.");
    await box("Osaka").click();
    await expect.poll(() => text("Chosen")).toBe("Tokyo");
    expect(await box("Kyoto").isDisabled()).toBe(false);
    await caption(browser, component, "Osaka is taken out, and Kyoto can be ticked again.");

    await box("Airport bus").click();
    await expect.poll(() => box("Airport bus").getAttribute("aria-checked")).toBe("true");
    await caption(browser, component, "Card: the whole card takes the press.");

    await box(checkboxNames.own).click();
    expect(await box(checkboxNames.own).isChecked()).toBe(false);
    await reset.click();
    await expect.poll(() => box(checkboxNames.own).isChecked()).toBe(true);
    const ticks = Promise.all(
      [checkboxNames.held, "Tokyo", "Osaka", "Airport bus"].map((name) => box(name).isChecked()),
    );
    expect(await ticks).toEqual([true, true, false, true]);
    await caption(
      browser,
      component,
      "Reset: the box's own first tick is back, and what the app and the groups hold stays.",
    );
  });

  test("a press before the page hydrates stays on a box of its own, and a box the app or a group holds shows what they hold", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const scripts = Promise.withResolvers<void>();
    await page.route(/\.js(?:\?|$)/, async (route) => {
      await scripts.promise;
      await route.continue();
    });
    await page.reload({ waitUntil: "commit" });
    const { box, pressAndShowTheBox, text } = partsOf(page);
    const isHydrated = () =>
      page.evaluate((mark) => document.documentElement.hasAttribute(mark), hydratedMark);
    for (const name of [checkboxNames.own, checkboxNames.live, "Tokyo"]) {
      await box(name).click();
    }
    const ticks = () =>
      Promise.all(
        [checkboxNames.own, checkboxNames.live, "Tokyo", "Osaka"].map((name) =>
          box(name).isChecked(),
        ),
      );
    expect(await ticks(), "before").toEqual([false, true, true, true]);
    expect(await isHydrated(), "hydrated").toBe(false);
    scripts.resolve();
    await expect.poll(isHydrated).toBe(true);
    await expect.poll(ticks).toEqual([false, false, false, true]);
    await page.unroute(/\.js(?:\?|$)/);
    await focusOn(browser, checkboxSectionId, component);
    await caption(browser, component, "Hydrated: the box of its own kept the early press.");
    await box("Tokyo").click();
    await expect.poll(() => text("Chosen")).toBe("Osaka, Tokyo");
    await pressAndShowTheBox("Turn it off");
    await expect.poll(() => box(checkboxNames.live).isDisabled()).toBe(true);
    await caption(browser, component, "The group and the button after it respond.");
  });
});
