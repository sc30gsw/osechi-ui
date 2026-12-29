import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import {
  chipClasses,
  chipExtras,
  type chipLooks,
  chipMeals,
  chipNames,
  chipSectionId,
  chipSides,
  chipTitles,
} from "#/src/sections/chip-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ChipSection.tsx"));

const component = "Chip";

function partsOf(page: Page) {
  const section = inSection(page, chipSectionId);
  const chip = (role: "checkbox" | "radio", name: string) =>
    section.getByRole(role, { name, exact: true });
  const seat = section.getByTitle(chipTitles.seat, { exact: true }).getByRole("checkbox");
  const on = async (role: "checkbox" | "radio", names: readonly string[]) => {
    const states = await Promise.all(names.map((name) => chip(role, name).isChecked()));
    return names.filter((_, index) => states[index]);
  };
  return {
    chip,
    on,
    seat,
    seatText: seat.locator("xpath=following-sibling::label"),
    meals: () => on("radio", chipMeals),
    extras: () => on("checkbox", chipExtras),
    said: (name: "Asked of the plan" | "Meal asked for" | "Things brought") =>
      section.getByRole("status", { name, exact: true }).textContent(),
    reset: section.getByRole("button", { name: "Bring the seat chip back", exact: true }),
    flip: (name: (typeof chipLooks)[number]) =>
      section.getByRole("button", { name, exact: true }).click(),
  };
}

describe("the chips of the playground", () => {
  test("a group of one follows a press and the arrow keys while the app takes them, and a group of several adds and takes out", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, chipSectionId, component);
    const page = playwrightPage(hydrated);
    const { chip, on, meals, extras, said, flip } = partsOf(page);
    const [rice, noodles, fruit] = chipMeals;
    const [umbrella, camera] = chipExtras;

    expect(await meals()).toEqual([rice]);
    await caption(browser, component, "Before: the rice box is chosen.");
    await chip("radio", noodles).click();
    await expect.poll(meals).toEqual([noodles]);
    await caption(browser, component, "After a press: the choice and its tick moved.");
    await page.keyboard.press("ArrowRight");
    await expect.poll(meals).toEqual([fruit]);
    await caption(browser, component, "Right arrow: the next meal is chosen.");

    await flip("Refuse the meal");
    await chip("radio", rice).click();
    await expect.poll(() => said("Meal asked for")).toBe(rice);
    await expect.poll(meals).toEqual([fruit]);
    await caption(browser, component, "Refuse: the app was asked, and the choice stays.");

    await chip("checkbox", chipNames.held).click();
    await expect.poll(() => said("Asked of the plan")).toBe("on");
    await expect.poll(() => chip("checkbox", chipNames.held).isChecked()).toBe(false);
    const [plain, green] = chipClasses;
    const [sea, mountain] = chipSides;
    expect(await on("radio", [plain, green, sea, mountain])).toEqual([green, sea]);
    await chip("radio", plain).click();
    await chip("radio", mountain).click();
    await expect.poll(() => on("radio", [plain, green, sea, mountain])).toEqual([plain, mountain]);
    await caption(browser, component, "A group and two chips that keep their own choice.");

    expect(await extras()).toEqual([camera]);
    await chip("checkbox", umbrella).click();
    await expect.poll(() => said("Things brought")).toBe(`${camera}, ${umbrella}`);
    await chip("checkbox", camera).click();
    await expect.poll(() => said("Things brought")).toBe(umbrella);
    expect(await extras()).toEqual([umbrella]);
    await caption(browser, component, "Several: a press adds one, and a second takes it out.");
  });

  test("each button after the chips changes the seat chip, and a reset of the form brings it back", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, chipSectionId, component);
    const page = playwrightPage(hydrated);
    const { seat, seatText, reset, flip } = partsOf(page);
    const read = (property: string) =>
      seatText.evaluate(
        (element, name) => getComputedStyle(element).getPropertyValue(name),
        property,
      );
    const changes = async (
      name: (typeof chipLooks)[number],
      property: string,
      check: string,
      staysOn = false,
    ) => {
      const before = await read(property);
      await flip(name);
      await expect.poll(() => read(property), { timeout: 5000 }).not.toBe(before);
      await caption(browser, component, check);
      if (!staysOn) await flip(name);
      if (!staysOn) await expect.poll(() => read(property)).toBe(before);
    };

    await caption(browser, component, "Looks: before. The seat chip is on.");
    await changes("Draw the chips with a line", "border-top-color", "Outline: a line and a tick.");
    await changes("Draw the chips lightly", "background-color", "Light: a pale ground.");
    await changes("Colour the chips olive", "background-color", "Colour: olive.", true);
    await changes("Keep the olive text white", "color", "The text on olive is the theme's white.");
    await changes("Enlarge the chips", "height", "Size: from sm to xl.");
    await changes("Square the chips", "border-top-left-radius", "Radius: the corners are square.");

    await flip("Mark the chips with a star");
    await expect.poll(() => seatText.innerText()).toContain("★");
    await caption(browser, component, "Icon: a star took the place of the tick.");

    await flip("Lock the seat chip");
    await seat.click();
    expect(await seat.isChecked()).toBe(true);
    await caption(browser, component, "Read-only: a press changes nothing.");
    await flip("Lock the seat chip");
    await seat.click();
    await expect.poll(() => seatText.innerText()).not.toContain("★");
    await caption(browser, component, "A press turns it off, and the icon goes.");
    await reset.click();
    await expect.poll(() => seat.isChecked()).toBe(true);
    await expect.poll(() => seatText.innerText()).toContain("★");
    await caption(browser, component, "Reset: the chip and its icon are back.");
    await flip("Disable the seat chip");
    await expect.poll(() => seat.isDisabled()).toBe(true);
    await caption(browser, component, "Disabled: the chip is half as strong.");
  });

  test("a press before the page hydrates stays on a chip of its own, and a chip the app holds goes back", async ({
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
    const { chip, seat, seatText } = partsOf(page);
    const held = chip("checkbox", chipNames.held);
    await seat.click();
    await held.click();
    expect([await seat.isChecked(), await held.isChecked()], "before").toEqual([false, true]);
    scripts.resolve();
    await expect
      .poll(() =>
        page.evaluate((mark) => document.documentElement.hasAttribute(mark), hydratedMark),
      )
      .toBe(true);
    await expect.poll(() => held.isChecked()).toBe(false);
    expect(await seat.isChecked()).toBe(false);
    await expect.poll(() => seatText.locator("svg").count()).toBe(0);
    await page.unroute(/\.js(?:\?|$)/);
    await focusOn(browser, chipSectionId, component);
    await caption(browser, component, "Hydrated: the early press stayed, and the tick is gone.");
  });
});
