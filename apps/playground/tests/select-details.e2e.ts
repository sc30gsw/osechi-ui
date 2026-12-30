import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  selectDetailsNames,
  selectDetailsPortals,
  selectDetailsSectionId,
  type selectDetailsToggles,
} from "#/src/sections/select-details-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/SelectDetailsSection.tsx"));

const component = "Select";
const portals = Object.values(selectDetailsPortals).map((id) => `#${id}`);

type Part = keyof typeof selectDetailsNames;

function partOf(hydrated: Parameters<typeof playwrightPage>[0], part: Part) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, selectDetailsSectionId);
  const field = section.getByRole("combobox", { name: selectDetailsNames[part], exact: true });
  const list = inSection(page, selectDetailsPortals[part]);
  return {
    page,
    section,
    field,
    list,
    names: () => list.getByRole("option").allTextContents(),
    marked: () => list.locator("[data-combobox-selected]").allTextContents(),
    isOpen: () => field.getAttribute("aria-expanded"),
    press: (name: (typeof selectDetailsToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click(),
  };
}

describe("the details of the selects of the playground", () => {
  test("the settings of a searchable field change when it opens, what it finds and what it marks", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, selectDetailsSectionId, component, portals);
    const { field, isOpen, marked, names, press } = partOf(hydrated, "text");

    await caption(browser, component, "Focus: before (opens). The focus opens the list.");
    await field.focus();
    await expect.poll(isOpen).toBe("true");
    await press("Stay shut on focus");
    await field.focus();
    expect(await isOpen()).toBe("false");
    await caption(browser, component, "Focus: after (stays shut).");
    await press("Stay shut on focus");

    await field.fill("cha");
    await expect.poll(names).toEqual(["Sencha", "Matcha", "Hojicha", "Genmaicha"]);
    await caption(browser, component, "Limit: before. All four teas have cha.");
    await press("Show two teas at most");
    await field.fill("ch");
    await expect.poll(names).toEqual(["Sencha", "Matcha"]);
    await caption(browser, component, "Limit: after. Two teas at most.");
    await press("Show two teas at most");

    await press("Find by the first letters");
    await field.fill("ma");
    await expect.poll(names).toEqual(["Matcha"]);
    await caption(browser, component, "Filter: after. Only the tea that starts with ma.");
    await press("Find by the first letters");

    await press("Mark the first tea");
    await press("Take the marked tea on leaving");
    await field.fill("ho");
    await expect.poll(marked).toEqual(["Hojicha"]);
    await caption(browser, component, "Mark: after. The first tea is marked.");
    await field.blur();
    await expect.poll(() => field.inputValue()).toBe("Hojicha");
    await caption(browser, component, "Leaving the field took the marked tea.");
  });

  test("the settings of the look change the tick, the arrow, the clear button and the options", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, selectDetailsSectionId, component, portals);
    const { field, isOpen, list, names, page, press, section } = partOf(hydrated, "look");
    const ticks = () => list.locator("svg").count();
    const arrow = section
      .locator(".osechi-Select-root")
      .nth(Object.keys(selectDetailsNames).indexOf("look"))
      .locator(".osechi-ComboboxChevron-root");
    const shows = async () => {
      await field.click();
      await expect.poll(isOpen).toBe("true");
    };
    const shuts = async () => {
      await page.keyboard.press("Escape");
      await expect.poll(isOpen).toBe("false");
    };

    await shows();
    await expect.poll(ticks).toBe(1);
    await caption(browser, component, "Tick: before. The chosen bowl has a tick.");
    await shuts();
    await press("Line the bowls up");
    await shows();
    await caption(browser, component, "Aligned: after. Every name starts at one place.");
    await shuts();
    await press("Hide the tick");
    await shows();
    await expect.poll(ticks).toBe(0);
    await caption(browser, component, "Tick: after. No tick.");
    await shuts();

    const colour = () => arrow.evaluate((element) => getComputedStyle(element).stroke);
    const plain = await colour();
    await press("Colour the arrow");
    await expect.poll(colour).not.toBe(plain);
    await caption(browser, component, "Arrow: after. The arrow is red.");
    await press("Show only the clear button");
    await expect.poll(() => arrow.count()).toBe(0);
    await caption(browser, component, "Only the clear button is left.");

    await press("Write the bowls in my way");
    await shows();
    await expect.poll(names).toEqual(["Rice bowl", "Soup bowl, on the table", "Tea bowl"]);
    await caption(browser, component, "Options: after. The app writes each option.");
    await list.getByRole("option").first().click();
    await expect.poll(() => field.inputValue()).toBe("Rice bowl");
  });

  test("the settings of a long list change its height and how it scrolls, and the app can hold it open", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, selectDetailsSectionId, component, portals);
    const { field, isOpen, list, page, press } = partOf(hydrated, "long");
    const height = () =>
      list
        .getByRole("listbox")
        .evaluate((element) => element.closest("[data-scrollarea-viewport]")?.clientHeight);

    await field.click();
    await expect.poll(height).toBe(160);
    await caption(browser, component, "Height: before. The seats take 160 pixels.");
    await page.keyboard.press("Escape");
    await press("Show more seats");
    await field.click();
    await expect.poll(height).toBe(320);
    await caption(browser, component, "Height: after. The seats take 320 pixels.");
    await page.keyboard.press("Escape");
    await press("Show more seats");

    await press("Move to a seat smoothly");
    await field.click();
    await page.keyboard.press("ArrowUp");
    await expect
      .poll(() => list.locator("[data-combobox-selected]").allTextContents())
      .toEqual(["Seat 40"]);
    await caption(browser, component, "Scroll: after. The list moves smoothly to the last seat.");
    await page.keyboard.press("Escape");

    await press("Hold the seats open");
    await expect.poll(isOpen).toBe("true");
    await field.click();
    await page.keyboard.press("Escape");
    expect(await isOpen()).toBe("true");
    await caption(browser, component, "Held open: after. Escape does not close the seats.");
  });
});
