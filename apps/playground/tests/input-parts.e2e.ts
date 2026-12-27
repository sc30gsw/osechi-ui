import { describe } from "@e2e-dev/web";
import { expect } from "e2e";

import {
  inputPartsNames,
  inputPartsSectionId,
  type inputPartsToggles,
} from "#/src/sections/input-parts-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/InputPartsSection.tsx"));

const component = "Input parts";

describe("the input parts of the playground", () => {
  test("each setting changes the sections, the loader, the colours, the order and the label of the field", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, inputPartsSectionId, component);
    const section = inSection(playwrightPage(hydrated), inputPartsSectionId);
    const field = section.getByRole("textbox", { name: inputPartsNames.live, exact: true });
    const flip = async (name: (typeof inputPartsToggles)[number]) => {
      await section.getByRole("button", { name, exact: true }).click();
      await field.evaluate((element) => element.scrollIntoView({ block: "center" }));
    };
    const read = (property: string) =>
      field.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
    const loaders = (side: "left" | "right") =>
      section.locator(`[data-position="${side}"] .osechi-Loader-root`).count();
    const hint = section.getByText(inputPartsNames.hint, { exact: true });
    const isAboveTheHint = async () => {
      const [upper, lower] = await Promise.all([field.boundingBox(), hint.boundingBox()]);
      return upper !== null && lower !== null && upper.y < lower.y;
    };

    await caption(browser, component, "Before: a field with a section at each side.");
    const narrow = Number.parseFloat(await read("padding-left"));
    await flip("Widen the left section");
    await expect.poll(async () => Number.parseFloat(await read("padding-left"))).toBe(narrow + 48);
    await caption(browser, component, "Left section, after: twice as wide.");

    await flip("Tint the right section");
    expect(await section.getByTitle("Ask about prices", { exact: true }).isVisible()).toBe(true);
    await caption(browser, component, "Right section, after: red, with a hint of its own.");

    await flip("Put a note in the field's foot");
    await expect
      .poll(() => section.getByText(inputPartsNames.note, { exact: true }).isVisible())
      .toBe(true);
    const box = async (locator: typeof field) => {
      const { y, height } = (await locator.boundingBox()) ?? {};
      return { y, height };
    };
    expect(await box(section.getByTitle("Ask about prices", { exact: true }))).toEqual(
      await box(field),
    );
    await caption(browser, component, "Bottom section, after: a note under the field.");
    await flip("Put a note in the field's foot");

    await flip("Load at the left");
    await expect.poll(() => loaders("left")).toBe(1);
    await caption(browser, component, "Loader, after: in place of the left section.");
    await flip("Load at the left");
    await flip("Load at the right");
    await expect.poll(() => loaders("right")).toBe(1);
    expect(await loaders("left")).toBe(0);
    expect(await section.locator(".osechi-Loader-root[data-type=dots]").count()).toBe(0);
    await flip("Change the loader");
    await expect.poll(() => section.locator(".osechi-Loader-root[data-type=dots]").count()).toBe(1);
    await caption(browser, component, "Loader, after: at the right, as grape dots.");
    await flip("Load at the right");

    const plain = await read("outline-color");
    await flip("Show the error");
    await expect.poll(() => read("outline-color")).not.toBe(plain);
    await caption(browser, component, "Error, after: a red line and a message.");
    await flip("Hide the error's colours");
    await expect.poll(() => read("outline-color")).toBe(plain);
    expect(await section.getByText(inputPartsNames.wrong, { exact: true }).isVisible()).toBe(true);
    await caption(browser, component, "Error with no colours, after: the message alone.");
    await flip("Show the error");

    await flip("Show the success");
    await expect.poll(() => read("outline-color")).not.toBe(plain);
    await flip("Hide the success's colours");
    await expect.poll(() => read("outline-color")).toBe(plain);
    await flip("Show the success");

    expect(await isAboveTheHint()).toBe(false);
    await flip("Put the hint last");
    await expect.poll(isAboveTheHint).toBe(true);
    await flip("Wrap the field");
    const around = section.getByRole("group", { name: inputPartsNames.container, exact: true });
    await expect.poll(() => around.getByRole("textbox").count()).toBe(1);
    await caption(
      browser,
      component,
      'Order, after: the hint is below the field, and "each" stands beside it.',
    );

    await flip("Mark it with an asterisk");
    await expect.poll(() => section.locator(".osechi-InputLabel-required").count()).toBe(1);
    expect(await field.getAttribute("required")).toBeNull();
    await flip("Name it with a div");
    await expect.poll(() => field.getAttribute("aria-labelledby")).not.toBeNull();
    await caption(
      browser,
      component,
      "Label, after: an asterisk, and a div that still names the field.",
    );
  });

  test("a theme gives every field its look, a prop of a field wins, tags are added and removed inside a field, and a select starts at its default", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, inputPartsSectionId, component);
    const section = inSection(playwrightPage(hydrated), inputPartsSectionId);
    const height = async (name: string) =>
      (await section.getByRole("textbox", { name, exact: true }).boundingBox())?.height ?? 0;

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
