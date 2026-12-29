import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  selectNames,
  selectPortals,
  selectSectionId,
  type selectToggles,
} from "#/src/sections/select-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/SelectSection.tsx"));

const component = "Select";
const portals = Object.values(selectPortals).map((id) => `#${id}`);

describe("the selects of the playground", () => {
  test("a press on an option reaches the app and stays only when the app takes it, and each setting changes the field", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, selectSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, selectSectionId);
    const field = section.getByRole("combobox", { name: selectNames.live, exact: true });
    const option = (name: string) =>
      inSection(page, selectPortals.live).getByRole("option", { name, exact: true });
    const asked = section.getByRole("status");
    const press = (name: (typeof selectToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const isOpen = () => field.getAttribute("aria-expanded");
    const choose = async (name: string) => {
      await field.click();
      await option(name).click();
      await expect.poll(isOpen).toBe("false");
    };

    await caption(browser, component, "Choose: before. Osaka, the app's value, is shown.");
    expect(await field.inputValue()).toBe("Osaka");
    await field.click();
    await expect.poll(() => option("Osaka").getAttribute("aria-selected")).toBe("true");
    await caption(browser, component, "The list opens under the field, with a tick at Osaka.");
    await option("Kyoto").click();
    await expect.poll(() => asked.textContent()).toBe("Kyoto");
    await expect.poll(() => field.inputValue()).toBe("Kyoto");
    await expect.poll(isOpen).toBe("false");
    await caption(browser, component, "Choose: after. The list closed, and Kyoto is shown.");

    await caption(browser, component, "Refuse: before (off). The app takes each choice.");
    await press("Refuse the city");
    await choose("Tokyo");
    expect(await asked.textContent()).toBe("Tokyo");
    expect(await field.inputValue()).toBe("Kyoto");
    await caption(browser, component, "Refuse: after (on). Tokyo was asked for, Kyoto stays.");
    await press("Refuse the city");

    await caption(browser, component, "Deselect: before (off). A second press empties the field.");
    await choose("Kyoto");
    await expect.poll(() => field.inputValue()).toBe("");
    await choose("Kyoto");
    await press("Keep the chosen city");
    await choose("Kyoto");
    expect(await field.inputValue()).toBe("Kyoto");
    await caption(browser, component, "Deselect: after (on). A second press keeps Kyoto.");
    await press("Keep the chosen city");

    await caption(browser, component, "Clear: before (off). There is only the arrow.");
    await press("Let the city be cleared");
    await caption(browser, component, "Clear: after (on). A button beside the arrow.");
    await section.locator(".osechi-InputClearButton-root").click();
    await expect.poll(() => field.inputValue()).toBe("");
    expect(await isOpen()).toBe("false");
    await caption(browser, component, "The button emptied the field, and the list stayed shut.");
    await press("Let the city be cleared");
    await choose("Osaka");

    await caption(browser, component, "Tick: before (off). The tick is before the name.");
    await press("Tick at the end");
    await field.click();
    const tickIsAfter = () =>
      option("Osaka").evaluate((element) => element.lastElementChild?.localName === "svg");
    await expect.poll(tickIsAfter).toBe(true);
    await caption(browser, component, "Tick: after (on). The tick is at the end.");
    await page.keyboard.press("Escape");
    await expect.poll(isOpen).toBe("false");
    await press("Tick at the end");

    await caption(browser, component, "Read only: before (off). A press opens the list.");
    await press("Only show the city");
    await field.click();
    expect(await isOpen()).toBe("false");
    await caption(browser, component, "Read only: after (on). A press opens nothing.");
    await press("Only show the city");

    await caption(browser, component, "Disabled: before (off).");
    await press("Turn the field off");
    await expect.poll(() => field.isDisabled()).toBe(true);
    await caption(browser, component, "Disabled: after (on). The field is half as strong.");
    await press("Turn the field off");

    await caption(browser, component, "Error: before (off).");
    await press("Show what is wrong");
    await expect.poll(() => field.getAttribute("aria-invalid")).toBe("true");
    await caption(browser, component, "Error: after (on). A red line and a message show.");
    await press("Show what is wrong");

    await caption(browser, component, "Size: before (sm).");
    const height = () => field.evaluate((element) => element.getBoundingClientRect().height);
    const small = await height();
    await press("Enlarge the field");
    await expect.poll(height).toBeGreaterThan(small);
    await caption(browser, component, "Size: after (xl). The field and its arrow are larger.");
  });

  test("typing finds an option, the keys choose it, and a store changes the value from outside", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, selectSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, selectSectionId);
    const field = section.getByRole("combobox", { name: selectNames.search, exact: true });
    const list = inSection(page, selectPortals.search);
    const names = () => list.getByRole("option").allTextContents();

    await caption(browser, component, "Search: before. Every airport is in the list.");
    await field.click();
    await expect.poll(async () => (await names()).length).toBe(6);
    await field.fill("na");
    await expect.poll(names).toEqual(["Narita", "Naha"]);
    await caption(browser, component, "Search: after. The airports with na are left.");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect.poll(() => field.inputValue()).toBe("Narita");
    await caption(browser, component, "The arrow keys and Enter chose Narita.");

    await field.fill("zz");
    await expect
      .poll(() => list.getByText("No airport has that name", { exact: true }).isVisible())
      .toBe(true);
    await caption(browser, component, "A text no airport has shows a message.");
    await field.blur();
    await expect.poll(() => field.inputValue()).toBe("Narita");
    await caption(browser, component, "Leaving the field brings Narita back.");

    await section.getByRole("button", { name: "Fly from Kansai", exact: true }).click();
    await expect.poll(() => field.inputValue()).toBe("Kansai");
    await caption(browser, component, "The app wrote Kansai through the store.");
  });

  test("the form sends the chosen value under the name, and the page from the server shows it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, selectSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, selectSectionId);
    const field = section.getByRole("combobox", { name: selectNames.form, exact: true });
    const sent = () =>
      section.locator("form").evaluate((form) => new FormData(form as HTMLFormElement).get("meal"));

    expect(await field.inputValue()).toBe("Bento");
    expect(await sent()).toBe("Bento");
    await caption(browser, component, "Form: before. Bento is sent.");
    await field.click();
    await inSection(page, selectPortals.form)
      .getByRole("option", { name: "Soba", exact: true })
      .click();
    await expect.poll(sent).toBe("Soba");
    await caption(browser, component, "Form: after. Soba is sent.");
  });
});
