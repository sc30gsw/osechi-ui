import { describe } from "@e2e-dev/web";
import { expect } from "e2e";

import { inputPartsNames, inputPartsSectionId } from "#/src/sections/input-parts-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { sizeOf, toHundredths } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/InputPartsSection.tsx"));

const component = "Input parts";

describe("the input parts of the playground", () => {
  test("the sections beside a field stay level with it above a note, and a link in a label leaves its box alone", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, inputPartsSectionId, component);
    const section = inSection(playwrightPage(hydrated), inputPartsSectionId);
    const boxOf = async (locator: ReturnType<typeof section.getByText>) => {
      const { y = Number.NaN } = (await locator.boundingBox()) ?? {};
      return { y: toHundredths(y), height: (await sizeOf(locator)).height };
    };
    const field = section.getByRole("textbox", { name: inputPartsNames.price, exact: true });

    await caption(browser, component, "Before: a field with a sign, a unit and a note under it.");
    const beside = section.locator(".osechi-Input-section").filter({
      hasText: new RegExp(`^${inputPartsNames.sign}$`),
    });
    expect(await boxOf(beside)).toEqual(await boxOf(field));
    expect(await section.getByText(inputPartsNames.note, { exact: true }).isVisible()).toBe(true);

    const terms = section.getByRole("checkbox", { name: inputPartsNames.terms, exact: true });
    await section.getByRole("link", { name: inputPartsNames.link, exact: true }).click();
    expect(await terms.isChecked()).toBe(false);
    await section.getByText(/^I accept the/).click({ position: { x: 5, y: 5 } });
    await expect.poll(() => terms.isChecked()).toBe(true);
    await caption(
      browser,
      component,
      "Label, after: its text ticks the box, and its link does not.",
    );
  });

  test("a theme gives every field its look, a prop of a field wins, tags are added and removed inside a field, and a select starts at its default", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, inputPartsSectionId, component);
    const section = inSection(playwrightPage(hydrated), inputPartsSectionId);
    const height = async (name: string) =>
      (await sizeOf(section.getByRole("textbox", { name, exact: true }))).height;

    await caption(
      browser,
      component,
      "Theme, before the tags change: both fields are grey and round. The second is xs.",
    );
    expect(await height(inputPartsNames.themed)).toBeGreaterThan(await height(inputPartsNames.own));

    const draft = section.getByRole("textbox", { name: "Add a tag", exact: true });
    const tags = () => section.locator(".osechi-Pill-label").allTextContents();
    await draft.fill("cocoa");
    await draft.press("Enter");
    await expect.poll(tags).toEqual(["tea", "coffee", "cocoa"]);
    await caption(browser, component, "Tags, after: cocoa is in.");
    const removeTea = section.getByRole("button", { name: "Remove tea", exact: true });
    expect(await removeTea.getAttribute("tabindex")).toBe("0");
    await removeTea.click();
    await expect.poll(tags).toEqual(["coffee", "cocoa"]);
    await caption(browser, component, "Tags, after: tea is out.");

    expect(await section.getByRole("combobox").inputValue()).toBe("Nara");
    await caption(browser, component, "Select, after: it starts at Nara, the second option.");
  });
});
