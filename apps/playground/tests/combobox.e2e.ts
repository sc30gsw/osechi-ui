import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const name = "Combobox";
const test = base.extend(showsOnly("../src/sections/ComboboxSection.tsx"));
const portals = ["[data-osechi-shared-portal-node]"];
const chosen = "[data-combobox-selected]";

describe("Combobox in a freshly hydrated page", () => {
  test("a button opens its list, the search narrows it, the keys pass over a sold-out fruit, and the choice reaches the form and can be cleared", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "combobox", name, portals);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "combobox").getByTestId("combobox-select");
    const target = card.getByRole("combobox", { name: /^Fruit/ });
    const dropdown = inSection(page, "combobox-portal").getByTestId("combobox-select-dropdown");
    const search = dropdown.getByRole("textbox", { name: "Search fruits", exact: true });
    const selected = dropdown.locator(chosen);
    const submitted = () => card.locator('input[name="fruit"]').inputValue();
    const holdsFocus = (field: typeof target) =>
      field.evaluate((element) => element === document.activeElement);

    await caption(browser, name, "Before: closed. The button says it opens a list.");
    expect(await target.getAttribute("aria-haspopup")).toBe("listbox");
    expect(await target.getAttribute("aria-expanded")).toBe("false");
    expect(await submitted()).toBe("");

    await target.click();
    await dropdown.waitFor();
    await expect.poll(() => holdsFocus(search)).toBe(true);
    await caption(browser, name, "After a press: the list is open and focus is in its search.");
    expect(await target.getAttribute("aria-expanded")).toBe("true");
    expect(await dropdown.getByRole("group").count()).toBe(2);

    await search.press("ArrowDown");
    await expect.poll(() => selected.textContent()).toBe("Lemon");
    expect(await search.getAttribute("aria-activedescendant")).toBe(
      await selected.getAttribute("id"),
    );
    await search.press("ArrowDown");
    await expect.poll(() => selected.textContent()).toBe("Yuzu");
    await caption(browser, name, "Arrow down twice: it passes over Orange, which is sold out.");
    await search.press("ArrowUp");
    await search.press("ArrowUp");
    await expect.poll(() => selected.textContent()).toBe("Pear");

    await search.fill("zzz");
    await dropdown.getByText("No fruit has that name", { exact: true }).waitFor();
    await caption(browser, name, "A search with no match says so.");
    await search.fill("yu");
    await expect.poll(() => dropdown.getByRole("option").count()).toBe(1);
    await search.press("ArrowDown");
    await search.press("Enter");
    await dropdown.waitFor({ state: "hidden" });
    await expect.poll(() => holdsFocus(target)).toBe(true);
    await caption(browser, name, "After Enter: Yuzu is chosen, and focus is back on the button.");
    expect(await target.textContent()).toContain("Yuzu");
    expect(await submitted()).toBe("Yuzu");

    await target.press("Tab");
    const clear = card.getByTestId("combobox-clear");
    await expect.poll(() => holdsFocus(clear)).toBe(true);
    await clear.press("Enter");
    await expect.poll(submitted).toBe("");
    await expect.poll(() => holdsFocus(target)).toBe(true);
    await caption(browser, name, "After Tab and Enter on the clear button: nothing is chosen.");
    expect(await target.textContent()).toContain("Pick a fruit");
  });

  test("each setting changes the size, the room, what a hover does and whether the list opens", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "combobox", name, portals);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "combobox").getByTestId("combobox-select");
    const target = card.getByRole("combobox", { name: /^Fruit/ });
    const dropdown = inSection(page, "combobox-portal").getByTestId("combobox-select-dropdown");
    const search = dropdown.getByRole("textbox", { name: "Search fruits", exact: true });
    const lemon = dropdown.getByRole("option", { name: "Lemon", exact: true });
    const toggle = (setting: string) =>
      card.getByRole("button", { name: setting, exact: true }).click();
    const styleOf = (option: typeof lemon, property: "fontSize" | "paddingTop") =>
      option.evaluate(
        (element, read) => Number.parseFloat(getComputedStyle(element)[read]),
        property,
      );
    const opens = async () => {
      await target.click();
      await dropdown.waitFor();
    };
    const closes = async () => {
      await search.press("Escape");
      await dropdown.waitFor({ state: "hidden" });
    };

    await opens();
    await search.press("ArrowDown");
    await dropdown.getByRole("option", { name: "Cherry", exact: true }).hover();
    await caption(browser, name, "Before: every setting is off. A hover keeps Lemon selected.");
    expect(await dropdown.locator(chosen).textContent()).toBe("Lemon");
    const small = await styleOf(lemon, "fontSize");
    const tight = await styleOf(dropdown, "paddingTop");
    await closes();

    await toggle("Large");
    await toggle("Room for more");
    await toggle("Reset on hover");
    await opens();
    await search.press("ArrowDown");
    await expect.poll(() => dropdown.locator(chosen).count()).toBe(1);
    await dropdown.getByRole("option", { name: "Pear", exact: true }).hover();
    await expect.poll(() => dropdown.locator(chosen).count()).toBe(0);
    await caption(
      browser,
      name,
      "Large, Room for more, Reset on hover: after (on). A hover takes the selection away.",
    );
    expect(await styleOf(lemon, "fontSize")).toBeGreaterThan(small);
    expect(await styleOf(dropdown, "paddingTop")).toBeGreaterThan(tight);
    await closes();

    await toggle("Read only");
    await target.click();
    await target.press("ArrowDown");
    await caption(browser, name, "Read only: after (on). No press and no key opens the list.");
    expect(await target.getAttribute("aria-expanded")).toBe("false");
    expect(await dropdown.isVisible()).toBe(false);
  });

  test("a field lists what matches its text, stops at the ends without a loop, and Escape closes it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "combobox", name, portals);
    const card = inSection(playwrightPage(hydrated), "combobox").getByTestId("combobox-field");
    const field = card.getByRole("combobox", { name: "Any fruit", exact: true });
    const dropdown = card.getByTestId("combobox-field-dropdown");
    const selected = dropdown.locator(chosen);

    await field.click();
    await dropdown.waitFor();
    await field.pressSequentially("e");
    await expect.poll(() => dropdown.getByRole("option").count()).toBe(5);
    await field.press("ArrowDown");
    await field.press("ArrowUp");
    await expect.poll(() => selected.textContent()).toBe("Lemon");
    await caption(browser, name, "Without a loop, arrow up on the first match stays there.");
    await field.press("Enter");
    await dropdown.waitFor({ state: "hidden" });
    expect(await field.inputValue()).toBe("Lemon");

    await field.fill("zzz");
    expect(await dropdown.isVisible()).toBe(false);
    await field.fill("p");
    await dropdown.waitFor();
    await field.press("Escape");
    await dropdown.waitFor({ state: "hidden" });
    await caption(browser, name, "After Escape: closed, and the field keeps its text.");
    expect(await field.inputValue()).toBe("p");
  });

  test("the dropdown takes the place and the width of the row, and the field in it has the keys", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "combobox", name, portals);
    const card = inSection(playwrightPage(hydrated), "combobox").getByTestId("combobox-basket");
    const field = card.getByRole("combobox", { name: "Basket", exact: true });
    const row = card.locator("div").first();
    const dropdown = card.getByTestId("combobox-basket-dropdown");

    await field.pressSequentially("Picnic");
    await dropdown.waitFor();
    await expect
      .poll(async () => {
        const [place, panel] = await Promise.all([row.boundingBox(), dropdown.boundingBox()]);
        if (place === null || panel === null) return "no box";
        return Math.abs(place.width - panel.width) < 1.5 && Math.abs(place.x - panel.x) < 1.5;
      })
      .toBe(true);
    await caption(browser, name, "The dropdown is as wide as the row, not as the field.");
    await field.press("ArrowDown");
    await field.press("Enter");
    await expect.poll(() => card.getByTestId("combobox-basket-made").textContent()).toBe("Picnic");
    await card.getByRole("button", { name: "Clear the basket", exact: true }).click();
    await expect.poll(() => field.inputValue()).toBe("");
  });

  test("a list picks several fruits for the form, and each setting of its search, its icons, its height and the form's text turns on and off", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "combobox", name, portals);
    const section = inSection(playwrightPage(hydrated), "combobox");
    const card = section.getByTestId("combobox-several");
    const target = card.getByRole("combobox", { name: /^Fruits/ });
    const dropdown = card.getByTestId("combobox-several-dropdown");
    const search = dropdown.getByRole("textbox", { name: "Search the basket", exact: true });
    const clear = card.getByRole("button", { name: "Empty the basket", exact: true });
    const selected = dropdown.locator(chosen);
    const toggle = (setting: string) =>
      card.getByRole("button", { name: setting, exact: true }).click();
    const submitted = () => card.locator('input[name="fruits"]').inputValue();
    const pick = (fruit: string) =>
      dropdown.getByRole("option", { name: fruit, exact: true }).click();

    await target.click();
    await dropdown.waitFor();
    await dropdown.getByRole("listbox", { name: "Pick any number", exact: true }).waitFor();
    await pick("Lemon");
    await pick("Pear");
    await expect.poll(submitted).toBe("Lemon,Pear");
    expect(await target.textContent()).toBe("2 in the basket");
    expect(await search.getAttribute("aria-haspopup")).toBe("listbox");
    await search.press("ArrowDown");
    await expect.poll(() => selected.count()).toBe(1);
    await caption(browser, name, "Before: every setting is off. Two fruits are in the form.");
    const list = dropdown.getByRole("listbox");
    const chevron = card.locator("svg").first();
    const look = async () => ({
      clear: (await sizeOf(clear)).width,
      arrow: await chevron.evaluate((element) => getComputedStyle(element).stroke),
      canClear: await clear.isEnabled(),
      submitted: await submitted(),
      isInvalid: await search.getAttribute("aria-invalid"),
      succeeds: (await dropdown.locator("[data-success]").count()) > 0,
      popup: await search.getAttribute("aria-haspopup"),
      scrolls: await list.evaluate((element) => element.scrollHeight > element.clientHeight),
    });
    const closes = async () => {
      await search.press("Escape");
      await dropdown.waitFor({ state: "hidden" });
    };
    const before = await look();
    await closes();
    await expect
      .poll(() => card.getByTestId("combobox-several-closings").textContent())
      .toBe("Closed from outside or by Escape in the list: 1");

    const switches = [
      "Large icons",
      "Blue arrow",
      "Clear button off",
      "Error",
      "No keys",
      "No ARIA",
      "Fill the page",
      "Slashes in the form",
    ];
    for (const each of switches) await toggle(each);
    await target.click();
    await dropdown.waitFor();
    await search.press("ArrowDown");
    await caption(
      browser,
      name,
      "After (on): large icons, a blue arrow, no clearing, an invalid search with no keys or ARIA, and a list that scrolls in the page.",
    );
    expect(await selected.count()).toBe(0);
    const [options, panel] = await Promise.all([list.boundingBox(), dropdown.boundingBox()]);
    if (options === null || panel === null) throw new Error("The list is not on the page.");
    expect(options.y + options.height).toBeLessThanOrEqual(panel.y + panel.height);
    const after = await look();
    expect(after).toMatchObject({
      canClear: false,
      submitted: "Lemon/Pear",
      isInvalid: "true",
      popup: null,
      scrolls: true,
    });
    expect(after.clear).toBeGreaterThan(before.clear);
    expect(after.arrow).not.toBe(before.arrow);
    await closes();

    for (const each of switches) await toggle(each);
    await toggle("Success");
    await target.click();
    await dropdown.waitFor();
    await caption(browser, name, "After (off): as before, and Success marks the search.");
    expect(await look()).toEqual({ ...before, succeeds: true });
    await closes();
    await toggle("Success");
  });

  test("letters typed on a button open its list and select the fruit, and Home and End go to its ends", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "combobox", name, portals);
    const card = inSection(playwrightPage(hydrated), "combobox").getByTestId("combobox-several");
    const target = card.getByRole("combobox", { name: /^Fruits/ });
    const dropdown = card.getByTestId("combobox-several-dropdown");
    const selected = dropdown.locator(chosen);

    await target.focus();
    await target.pressSequentially("pl");
    await dropdown.waitFor();
    await expect.poll(() => selected.textContent()).toBe("Plum");
    await caption(browser, name, "Typing p and l on the closed button opens it and selects Plum.");
    await target.press("Home");
    await expect.poll(() => selected.textContent()).toBe("Lemon");
    await target.press("End");
    await expect.poll(() => selected.textContent()).toBe("Plum");
    expect(await target.getAttribute("aria-activedescendant")).toBe(
      await selected.getAttribute("id"),
    );
    await caption(browser, name, "Home selects the first fruit, and End the last one.");
    await target.press("Enter");
    await expect.poll(() => target.textContent()).toBe("1 in the basket");
    const search = dropdown.getByRole("textbox", { name: "Search the basket", exact: true });
    await search.fill("pl");
    await expect.poll(() => dropdown.getByRole("option").count()).toBe(2);
    await expect.poll(() => selected.textContent()).toBe("Plum");
    await search.press("Enter");
    await expect.poll(() => target.textContent()).toBe("0 in the basket");
    await caption(browser, name, "A search keeps Plum selected, and Enter takes it out again.");
    await search.press("Escape");
    await dropdown.waitFor({ state: "hidden" });
  });

  test("the keys, the ARIA attributes, the open state, the autocomplete and the outline of a field in a row turn off and on", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "combobox", name, portals);
    const card = inSection(playwrightPage(hydrated), "combobox").getByTestId("combobox-basket");
    const field = card.getByLabel("Basket", { exact: true });
    const selected = card.locator(chosen);
    const toggle = (setting: string) =>
      card.getByRole("button", { name: setting, exact: true }).click();

    expect(await field.getAttribute("autocomplete")).toBe("off");
    await toggle("Offer my own names");
    await expect.poll(() => field.getAttribute("autocomplete")).toBe("nickname");
    await toggle("Offer my own names");
    const outlined = card.locator('.outlined input[aria-label="Basket"]');
    expect(await outlined.count()).toBe(0);
    await toggle("Outline");
    await expect.poll(() => outlined.count()).toBe(1);
    await caption(browser, name, "Outline: after (on). The target's class is on the field.");
    await toggle("Outline");
    await expect.poll(() => outlined.count()).toBe(0);
    await toggle("ARIA off");
    await expect.poll(() => field.getAttribute("aria-haspopup")).toBe(null);
    await toggle("ARIA off");
    await expect.poll(() => field.getAttribute("aria-haspopup")).toBe("listbox");
    expect(await field.getAttribute("aria-expanded")).toBe("false");
    await toggle("Open state off");
    await expect.poll(() => field.getAttribute("aria-expanded")).toBe(null);
    await toggle("Open state off");
    await expect.poll(() => field.getAttribute("aria-expanded")).toBe("false");
    await caption(browser, name, "Before: Keys off is off. An arrow selects the option.");
    await field.pressSequentially("Pi");
    await field.press("ArrowDown");
    await expect.poll(() => selected.count()).toBe(1);
    await field.press("Escape");
    await toggle("Keys off");
    await field.pressSequentially("c");
    await field.press("Escape");
    await caption(browser, name, "Keys off: after (on). Escape does not close the list.");
    const dropdown = card.getByTestId("combobox-basket-dropdown");
    expect(await dropdown.isVisible()).toBe(true);
    await toggle("Keys off");
    await field.pressSequentially("k");
    await dropdown.waitFor();
    await field.press("Escape");
    await dropdown.waitFor({ state: "hidden" });
  });

  test("a list of 10,000 numbers renders the rows in view and the keys reach the last one", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "combobox", name, portals);
    const card = inSection(playwrightPage(hydrated), "combobox").getByTestId("combobox-long");
    const target = card.getByRole("combobox", { name: /^Number/ });
    const dropdown = card.getByTestId("combobox-long-dropdown");
    const selected = dropdown.locator(chosen);

    await target.click();
    await dropdown.waitFor();
    expect(await dropdown.getByRole("option").count()).toBeLessThan(20);
    await target.press("ArrowDown");
    await expect.poll(() => selected.textContent()).toBe("Number 1");
    await target.press("ArrowUp");
    await expect.poll(() => selected.textContent()).toBe("Number 10000");
    await caption(browser, name, "Arrow up from the first of 10,000 goes round to the last.");
    expect(await selected.getAttribute("aria-posinset")).toBe("10000");
    expect(await dropdown.getByRole("option").count()).toBeLessThan(20);
    await target.press("Enter");
    await dropdown.waitFor({ state: "hidden" });
    expect(await target.textContent()).toContain("Number 10000");
  });
});
