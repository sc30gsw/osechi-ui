import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  autocompleteNames,
  autocompletePortals,
  autocompleteSectionId,
  type autocompleteToggles,
} from "#/src/sections/autocomplete-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/AutocompleteSection.tsx"));

const component = "Autocomplete";
const portals = Object.values(autocompletePortals).map((id) => `#${id}`);

describe("the autocompletes of the playground", () => {
  test("a text typed or taken from the list reaches the app and stays only when the app takes it, and each setting changes the field", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, autocompleteSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, autocompleteSectionId);
    const field = section.getByRole("combobox", { name: autocompleteNames.live, exact: true });
    const list = inSection(page, autocompletePortals.live);
    const names = () => list.getByRole("option").allTextContents();
    const asked = section.getByRole("status", { name: "Asked for", exact: true });
    const press = (name: (typeof autocompleteToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const isOpen = () => field.getAttribute("aria-expanded");

    await caption(browser, component, "Write: before. Hakone, the app's text, is in the field.");
    await field.click();
    await expect.poll(names).toEqual(["Hakone"]);
    await field.fill("ha");
    await expect.poll(names).toEqual(["Hakone", "Hakuba"]);
    await caption(browser, component, "The list has the towns with ha.");
    await list.getByRole("option", { name: "Hakuba", exact: true }).click();
    await expect.poll(() => field.inputValue()).toBe("Hakuba");
    await expect.poll(() => asked.textContent()).toBe("Hakuba");
    await expect.poll(isOpen).toBe("false");
    await caption(browser, component, "Write: after. A press on Hakuba wrote it in the field.");

    await field.fill("My village");
    await expect.poll(() => list.getByRole("option").count()).toBe(0);
    await field.blur();
    expect(await field.inputValue()).toBe("My village");
    await caption(browser, component, "A text that is not in the list stays too.");

    await caption(browser, component, "Refuse: before (off). The app takes each text.");
    await press("Refuse the town");
    await field.press("End");
    await field.pressSequentially("s");
    await expect.poll(() => asked.textContent()).toBe("My villages");
    await expect.poll(() => field.inputValue()).toBe("My village");
    await caption(browser, component, "Refuse: after (on). An s was asked for, the text stays.");
    await press("Refuse the town");

    await caption(browser, component, "Clear: before (off).");
    await press("Let the town be cleared");
    await caption(browser, component, "Clear: after (on). A button at the end of the field.");
    await section.locator(".osechi-InputClearButton-root").click();
    await expect.poll(() => field.inputValue()).toBe("");
    await caption(browser, component, "The button emptied the field.");
    await press("Let the town be cleared");

    await caption(browser, component, "First town: before (off). Enter takes no option.");
    await press("Mark the first town");
    await field.fill("ka");
    await expect
      .poll(() => list.locator("[data-combobox-selected]").allTextContents())
      .toEqual(["Karuizawa"]);
    await caption(browser, component, "First town: after (on). The first option is marked.");
    await page.keyboard.press("Enter");
    await expect.poll(() => field.inputValue()).toBe("Karuizawa");
    await press("Mark the first town");

    await caption(browser, component, "Read only: before (off). A press opens the list.");
    await press("Only show the town");
    await field.click();
    expect(await isOpen()).toBe("false");
    await caption(browser, component, "Read only: after (on). A press opens nothing.");
    await press("Only show the town");

    await caption(browser, component, "Disabled: before (off).");
    await press("Turn the town off");
    await expect.poll(() => field.isDisabled()).toBe(true);
    await caption(browser, component, "Disabled: after (on). The field is half as strong.");
    await press("Turn the town off");

    await caption(browser, component, "Error: before (off).");
    await press("Show what is wrong with the town");
    await expect.poll(() => field.getAttribute("aria-invalid")).toBe("true");
    await caption(browser, component, "Error: after (on). A red line and a message show.");
    await press("Show what is wrong with the town");

    await caption(browser, component, "Size: before (sm).");
    const height = () => field.evaluate((element) => element.getBoundingClientRect().height);
    const small = await height();
    await press("Enlarge the town");
    await expect.poll(height).toBeGreaterThan(small);
    await caption(browser, component, "Size: after (xl). The field is larger.");
  });

  test("the keys take an option, and a store writes the text from outside", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, autocompleteSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, autocompleteSectionId);
    const field = section.getByRole("combobox", { name: autocompleteNames.store, exact: true });

    await caption(browser, component, "Keys: before. The field is empty.");
    await field.fill("street");
    await expect
      .poll(() => inSection(page, autocompletePortals.store).getByRole("option").count())
      .toBe(3);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect.poll(() => field.inputValue()).toBe("Matsu street");
    await expect
      .poll(() =>
        section.getByRole("status", { name: "Pressed street", exact: true }).textContent(),
      )
      .toBe("Matsu street");
    await caption(browser, component, "Keys: after. The arrow keys and Enter took Matsu street.");

    await section.getByRole("button", { name: "Write my street", exact: true }).click();
    await expect.poll(() => field.inputValue()).toBe("Take street 3");
    await caption(browser, component, "The app wrote its own text through the store.");

    const names = () =>
      inSection(page, autocompletePortals.store).getByRole("option").allTextContents();
    const press = (name: (typeof autocompleteToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    await press("Find a street by its start");
    await press("Write the streets with a number");
    await field.fill("Ma");
    await expect.poll(names).toEqual(["2. Matsu street"]);
    await caption(browser, component, "Its own filter and options: after. The start counts.");

    await press("Keep the streets shut on focus");
    await field.focus();
    expect(await field.getAttribute("aria-expanded")).toBe("false");
    await caption(browser, component, "Focus: after. The list stays shut.");
  });

  test("the form sends the text under the name, and the page from the server shows it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, autocompleteSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, autocompleteSectionId);
    const field = section.getByRole("combobox", { name: autocompleteNames.form, exact: true });
    const sent = () =>
      section.locator("form").evaluate((form) => new FormData(form as HTMLFormElement).get("dish"));

    expect(await field.inputValue()).toBe("Udon");
    expect(await sent()).toBe("Udon");
    await caption(browser, component, "Form: before. Udon is sent.");
    await field.fill("Oden");
    await expect.poll(sent).toBe("Oden");
    await caption(browser, component, "Form: after. Oden, which is not in the list, is sent.");
  });
});
