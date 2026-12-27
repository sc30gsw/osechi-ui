import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import {
  type radioLooks,
  radioNames,
  radioSectionId,
  radioTitles,
  type radioToggles,
} from "#/src/sections/radio-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/RadioSection.tsx"));

const component = "Radio";

function partsOf(page: Page) {
  const section = inSection(page, radioSectionId);
  const radio = (name: string) => section.getByRole("radio", { name, exact: true });
  return {
    radio,
    reset: section.getByRole("button", { name: "Bring the first seat back", exact: true }),
    pressAndShowTheGroup: async (name: (typeof radioToggles)[number]) => {
      await section.getByRole("button", { name, exact: true }).click();
      await radio("By bus").evaluate((node) => node.scrollIntoView({ block: "center" }));
    },
    flipLook: async (name: (typeof radioLooks)[number]) => {
      await section.getByRole("button", { name, exact: true }).click();
      await radio(radioNames.table).evaluate((node) => node.scrollIntoView({ block: "center" }));
    },
    mark: section.getByRole("img", { name: radioNames.plain, exact: true }),
    titled: (title: string) => section.getByTitle(title, { exact: true }),
    asked: () => section.getByRole("status", { name: "Asked for", exact: true }).textContent(),
    message: (text: string) => section.getByText(text, { exact: true }),
    label: (text: string) => section.locator("label").getByText(text, { exact: true }),
    group: section.getByRole("radiogroup", { name: radioNames.group, exact: true }),
    chosen: async (names: readonly string[]) => {
      const states = await Promise.all(names.map((name) => radio(name).isChecked()));
      return names.filter((_, index) => states[index]);
    },
  };
}

const ways = ["By train", "By bus", "On foot"];
const cities = ["Tokyo", "Osaka", "Kyoto"];

describe("the radios of the playground", () => {
  test("a choice reaches the app and stays only when the app takes it, and each button after the radios changes the group", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, radioSectionId, component);
    const page = playwrightPage(hydrated);
    const { radio, pressAndShowTheGroup, asked, message, label, group, chosen } = partsOf(page);
    const bus = radio("By bus");
    const read = (property: string) =>
      bus.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
    const place = async () =>
      ((await bus.boundingBox())?.x ?? 0) - ((await label("By bus").boundingBox())?.x ?? 0);

    expect(await chosen(ways)).toEqual([]);
    await caption(browser, component, "Choice: before. Nothing is chosen.");
    await bus.click();
    await expect.poll(asked).toBe("By bus");
    expect(await chosen(ways)).toEqual(["By bus"]);
    await caption(browser, component, "Choice: after. The app took it, and it stays.");

    await page.keyboard.press("ArrowDown");
    await expect.poll(() => chosen(ways)).toEqual(["On foot"]);
    await caption(browser, component, "Down arrow: the next radio is chosen.");

    await pressAndShowTheGroup("Refuse the choice");
    await bus.click();
    await expect.poll(asked).toBe("By bus");
    await expect.poll(() => chosen(ways)).toEqual(["On foot"]);
    await caption(
      browser,
      component,
      "Refuse: the app was asked for the bus, and the choice stays.",
    );
    await pressAndShowTheGroup("Refuse the choice");

    await pressAndShowTheGroup("Make it read-only");
    await radio("By train").click();
    await expect.poll(() => chosen(ways)).toEqual(["On foot"]);
    expect(await asked()).toBe("By bus");
    await caption(browser, component, "Read-only: a press changes nothing and asks for nothing.");
    await pressAndShowTheGroup("Make it read-only");

    await pressAndShowTheGroup("Turn it off");
    await expect.poll(() => bus.isDisabled()).toBe(true);
    await caption(browser, component, "Disabled: the radios and their labels are half as strong.");
    await pressAndShowTheGroup("Turn it off");

    await pressAndShowTheGroup("Show its error");
    await expect.poll(() => group.getAttribute("aria-invalid")).toBe("true");
    expect(await message("Choose how to go").isVisible()).toBe(true);
    await caption(browser, component, "Error: the message of the group shows.");
    await pressAndShowTheGroup("Show its error");

    expect(await place()).toBeLessThan(0);
    await pressAndShowTheGroup("Put the labels at the left");
    await expect.poll(place).toBeGreaterThan(0);
    await caption(browser, component, "Label: each now stands before its radio.");
    await pressAndShowTheGroup("Put the labels at the left");

    await bus.click();
    const ground = () => read("background-color");
    await pressAndShowTheGroup("Outline it");
    await expect.poll(ground).toBe("rgba(0, 0, 0, 0)");
    await caption(browser, component, "Outline: only the line and the dot have the colour.");
    await pressAndShowTheGroup("Outline it");

    const small = Number.parseFloat(await read("width"));
    await pressAndShowTheGroup("Enlarge it");
    await expect.poll(async () => Number.parseFloat(await read("width"))).toBeGreaterThan(small);
    await caption(browser, component, "Size: the group went from sm to xl.");
    await pressAndShowTheGroup("Enlarge it");
  });

  test("the cards are one tab stop, the arrow keys choose and pass over a disabled card, and a form reset brings back the first seat alone", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, radioSectionId, component);
    const page = playwrightPage(hydrated);
    const { radio, reset, pressAndShowTheGroup, chosen } = partsOf(page);
    const focused = () => page.evaluate(() => document.activeElement?.textContent?.trim());

    await radio("Kyoto").click();
    await expect.poll(() => chosen(cities)).toEqual(["Kyoto"]);
    await caption(browser, component, "Card: the whole card takes the press.");
    await radio(radioNames.held).focus();
    await page.keyboard.press("Tab");
    expect(await focused()).toBe("Kyoto");
    await caption(browser, component, "Tab: it goes to the chosen card alone.");
    await page.keyboard.press("ArrowUp");
    await expect.poll(() => chosen(cities)).toEqual(["Osaka"]);
    await caption(browser, component, "Up arrow: Osaka is chosen.");
    await page.keyboard.press("ArrowUp");
    await expect.poll(() => chosen(cities)).toEqual(["Tokyo"]);
    await pressAndShowTheGroup("Take Osaka away");
    await expect.poll(() => radio("Osaka").isDisabled()).toBe(true);
    await radio("Tokyo").focus();
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => chosen(cities)).toEqual(["Kyoto"]);
    expect(await focused()).toBe("Kyoto");
    await caption(browser, component, "Osaka is disabled: the arrow goes from Tokyo to Kyoto.");

    await radio("Aisle").click();
    await expect.poll(() => chosen(["Window", "Aisle"])).toEqual(["Aisle"]);
    await reset.click();
    await expect.poll(() => chosen(["Window", "Aisle", ...cities])).toEqual(["Window", "Kyoto"]);
    await caption(browser, component, "Reset: the first seat is back, and the city stays.");
  });

  test("a radio of its own, a mark alone and two cards the app holds take each setting of their looks", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, radioSectionId, component);
    const page = playwrightPage(hydrated);
    const { radio, flipLook, mark, titled, message, chosen } = partsOf(page);
    const seat = radio(radioNames.table);
    const upper = radio("Upper berth");
    const styleOf = (part: typeof seat, property: string) =>
      part.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
    const both = [seat, mark];
    const eachShows = async (property: string, value: string) => {
      for (const part of both) await expect.poll(() => styleOf(part, property)).toBe(value);
    };

    expect(await titled(radioTitles.table).getByRole("radio").count()).toBe(1);
    expect(await titled(radioTitles.cards).getByRole("radio").count()).toBe(cities.length);
    expect(await message("For four people").isVisible()).toBe(true);
    await caption(browser, component, "Looks: before. A seat, a mark and two berths.");

    await flipLook("Lock the seat");
    await seat.click();
    expect(await seat.isChecked()).toBe(false);
    await caption(browser, component, "Lock: a press on the locked seat chooses nothing.");
    await flipLook("Lock the seat");
    await seat.click();
    await expect.poll(() => seat.isChecked()).toBe(true);
    await caption(browser, component, "Lock: after it is off, a press chooses the seat.");

    const icons = [titled(radioTitles.table).locator("svg"), mark.locator("svg")];
    const drawn = () => Promise.all(icons.map((icon) => icon.innerHTML()));
    const colours = () => Promise.all(icons.map((icon) => styleOf(icon, "color")));
    const changedFrom = async (read: () => Promise<string[]>, before: string[]) =>
      (await read()).map((now, index) => now !== before[index]);
    const dots = await drawn();
    await flipLook("Tick them");
    await expect.poll(() => changedFrom(drawn, dots)).toEqual([true, true]);
    const plain = await colours();
    await flipLook("Make the ticks yellow");
    await expect.poll(() => changedFrom(colours, plain)).toEqual([true, true]);
    await caption(browser, component, "Icon: a yellow tick took the place of the dot.");

    await flipLook("Square them");
    await eachShows("border-top-left-radius", "0px");
    await expect.poll(() => styleOf(upper, "border-top-left-radius")).toBe("0px");
    const small = await Promise.all(both.map((part) => styleOf(part, "width")));
    await flipLook("Grow them");
    for (const [index, part] of both.entries()) {
      await expect
        .poll(async () => Number.parseFloat(await styleOf(part, "width")))
        .toBeGreaterThan(Number.parseFloat(small[index]));
    }
    await caption(browser, component, "Shape: the corners are square and the circles are larger.");

    const line = () => styleOf(seat, "outline-color");
    const calm = await line();
    await flipLook("Give the seat an error");
    await expect.poll(() => message("The table is taken").isVisible()).toBe(true);
    await expect.poll(line).not.toBe(calm);
    await caption(browser, component, "Error: the seat has a message and a red line.");
    await flipLook("Keep the error off its circle");
    await expect.poll(line).toBe(calm);
    await caption(browser, component, "Error: the message stays, and the line is gone.");
    await flipLook("Give the seat an error");

    await flipLook("Disable the seat and the mark");
    await expect.poll(() => seat.isDisabled()).toBe(true);
    await expect.poll(() => mark.getAttribute("data-disabled")).not.toBeNull();
    expect(await mark.getAttribute("data-checked")).not.toBeNull();
    await flipLook("Clear the mark");
    await expect.poll(() => mark.getAttribute("data-checked")).toBeNull();
    await caption(browser, component, "Disabled: the seat and the mark, which is clear now.");

    await radio("Lower berth").click();
    await expect.poll(() => chosen(["Upper berth", "Lower berth"])).toEqual(["Lower berth"]);
    await page.keyboard.press("ArrowUp");
    await expect.poll(() => chosen(["Upper berth", "Lower berth"])).toEqual(["Upper berth"]);
    await caption(browser, component, "Berths: the arrow goes to the card of the same name.");
    const border = await styleOf(upper, "border-top-width");
    expect(border).not.toBe("0px");
    await flipLook("Take the lines off the berths");
    await expect.poll(() => styleOf(upper, "border-top-width")).toBe("0px");
    await caption(browser, component, "Berths: the cards have no line.");
  });

  test("a press before the page hydrates stays on radios of their own, and radios the app or a group holds show what they hold", async ({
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
    const { radio, asked, chosen, pressAndShowTheGroup } = partsOf(page);
    const isHydrated = () =>
      page.evaluate((mark) => document.documentElement.hasAttribute(mark), hydratedMark);
    const pressed = ["Aisle", radioNames.held, "By bus"];
    for (const name of pressed) await radio(name).click();
    expect(await chosen(pressed), "before").toEqual(pressed);
    expect(await isHydrated(), "hydrated").toBe(false);
    scripts.resolve();
    await expect.poll(isHydrated).toBe(true);
    await expect.poll(() => chosen(["Window", ...pressed])).toEqual(["Aisle"]);
    await page.unroute(/\.js(?:\?|$)/);
    await focusOn(browser, radioSectionId, component);
    await caption(browser, component, "Hydrated: the seat kept the early press.");
    await radio("By bus").click();
    await expect.poll(asked).toBe("By bus");
    expect(await chosen(ways)).toEqual(["By bus"]);
    await pressAndShowTheGroup("Turn it off");
    await expect.poll(() => radio("By bus").isDisabled()).toBe(true);
    await caption(browser, component, "The group and the button after it respond.");
  });
});
