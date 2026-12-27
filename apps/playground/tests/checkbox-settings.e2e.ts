import { describe } from "@e2e-dev/web";
import { expect } from "e2e";

import {
  checkboxSettingsNames,
  checkboxSettingsSectionId,
  type checkboxSettingsToggles,
} from "#/src/sections/checkbox-settings-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import type { Page } from "playwright";

const test = base.extend(showsOnly("../src/sections/CheckboxSettingsSection.tsx"));

const component = "Checkbox settings";

function partsOf(page: Page) {
  const section = inSection(page, checkboxSettingsSectionId);
  return {
    section,
    box: (name: string) => section.getByRole("checkbox", { name, exact: true }),
    flip: (name: (typeof checkboxSettingsToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click(),
  };
}

describe("the settings of a checkbox in the playground", () => {
  test("the link in a label leaves the box as it is, and each setting changes the box, the card and the indicator", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, checkboxSettingsSectionId, component);
    const { section, box, flip } = partsOf(playwrightPage(hydrated));
    const terms = box(checkboxSettingsNames.terms);
    const read = (name: string, property: string) =>
      box(name).evaluate(
        (element, key) => getComputedStyle(element).getPropertyValue(key),
        property,
      );

    await caption(browser, component, "Before: nothing is ticked but the star.");
    await section.getByRole("link", { name: checkboxSettingsNames.link, exact: true }).click();
    expect(await terms.isChecked()).toBe(false);
    await section.getByText(/^I accept the/).click({ position: { x: 5, y: 5 } });
    await expect.poll(() => terms.isChecked()).toBe(true);
    await caption(
      browser,
      component,
      "Label, after: its text ticks the box, and its link does not.",
    );

    const plain = await read(checkboxSettingsNames.terms, "outline-color");
    await flip("Show the error");
    await expect.poll(() => read(checkboxSettingsNames.terms, "outline-color")).not.toBe(plain);
    await caption(browser, component, "Error, after: a red line and a message.");
    await flip("Hide the error's colours");
    await expect.poll(() => read(checkboxSettingsNames.terms, "outline-color")).toBe(plain);
    expect(await section.getByText("Accept them to go on", { exact: true }).isVisible()).toBe(true);
    await flip("Give the box a frame");
    expect(await section.getByTitle("Framed", { exact: true }).isVisible()).toBe(true);
    await caption(browser, component, "Frame, after: wrapperProps reach the root.");

    const mark = box(checkboxSettingsNames.star)
      .locator("xpath=..")
      .locator(".osechi-Checkbox-icon");
    const colour = await mark.evaluate((element) => getComputedStyle(element).color);
    await flip("Use a star");
    await expect.poll(() => mark.locator("svg").getAttribute("viewBox")).toBe("0 0 12 12");
    await flip("Colour the mark");
    await expect
      .poll(() => mark.evaluate((element) => getComputedStyle(element).color))
      .not.toBe(colour);
    await caption(browser, component, "Icon, after: a yellow star in place of the tick.");

    const card = box(checkboxSettingsNames.card);
    await card.click();
    await expect.poll(() => card.getAttribute("aria-checked")).toBe("true");
    const indicator = section.getByRole("img", {
      name: checkboxSettingsNames.indicator,
      exact: true,
    });
    expect(await indicator.getAttribute("data-checked")).toBe("");
    expect(await section.getByText("Insured", { exact: true }).isVisible()).toBe(true);
    await caption(
      browser,
      component,
      "Card, after: the app holds it, and the indicator below follows.",
    );
    expect(await read(checkboxSettingsNames.card, "border-top-style")).toBe("solid");
    await flip("Take its line away");
    await expect.poll(() => read(checkboxSettingsNames.card, "border-top-style")).toBe("none");
    await flip("Choose it partly");
    await expect.poll(() => card.getAttribute("aria-checked")).toBe("mixed");
    await caption(browser, component, "Card, after: partly chosen, with no line.");
  });

  test("each setting of a group changes its label, its message, its presses and what its form sends", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, checkboxSettingsSectionId, component);
    const { section, box, flip } = partsOf(playwrightPage(hydrated));
    const send = () => section.getByRole("button", { name: "Send the meals", exact: true }).click();
    const sent = () =>
      section.getByRole("status", { name: checkboxSettingsNames.sent, exact: true }).textContent();
    const asterisks = () => section.locator(".osechi-InputLabel-required").count();

    await caption(browser, component, "Before: Breakfast and Dinner are chosen.");
    await send();
    await expect.poll(sent).toBe("Breakfast,Dinner");
    await flip("Part the values with a slash");
    await send();
    await expect.poll(sent).toBe("Breakfast/Dinner");
    await caption(browser, component, "Form, after: a slash stands between the values.");
    await flip("Turn the hidden field off");
    await send();
    await expect.poll(sent).toBe("nothing");
    await caption(
      browser,
      component,
      "Form, after: with its hidden field off, the group sends nothing.",
    );

    await flip("Mark it with an asterisk");
    await expect.poll(asterisks).toBe(1);
    await flip("Mark it with an asterisk");
    await expect.poll(asterisks).toBe(0);
    await flip("Mark the group as required");
    await expect.poll(asterisks).toBe(1);
    await flip("Show the group's error");
    expect(await section.getByText("Lunch is sold out", { exact: true }).isVisible()).toBe(true);
    await caption(browser, component, "Group, after: required, with an error.");

    await flip("Make the group read-only");
    await box("Lunch").click();
    await expect.poll(() => box("Lunch").isChecked()).toBe(false);
    await caption(browser, component, "Read-only, after: a press changes nothing.");
  });
});
