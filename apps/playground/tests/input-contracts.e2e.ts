import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/InputSection.tsx"));

const sectionId = "input";
const component = "Input.Wrapper and Input";

describe("the inputs in the Input section", () => {
  test("a wrapper given an error and a success shows the error alone, shows the success in its place once the error is gone, with the field's line in the colour of each, and an Input's loader takes half its section's width", async ({
    browser,
    hydrated,
    expectedLiteral: expected,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const wrapper = section.getByTestId("input-wrapper");
    const field = section.getByRole("textbox", { name: "Account name", exact: true });
    const id = (await field.getAttribute("id")) ?? "";
    const line = () => field.evaluate((input) => getComputedStyle(input).outlineColor);

    await caption(
      browser,
      component,
      "Before: the field is empty, and the wrapper has an error and a success. Only the error shows, and the line is red.",
    );
    await expect.poll(() => wrapper.getByText("Enter a name", { exact: true }).count()).toBe(1);
    expect(await wrapper.getByText("Looks good", { exact: true }).count()).toBe(0);
    expect(await field.getAttribute("aria-describedby")).toBe(`${id}-error ${id}-description`);
    await expect.poll(line).toBe(expected("--osechi-color-error"));

    await field.fill("Ada");
    await field.blur();
    await expect.poll(() => wrapper.getByText("Looks good", { exact: true }).count()).toBe(1);
    await caption(
      browser,
      component,
      "After: the field has a name, so the error is gone. The success takes its place and describes the field, and the line is teal.",
    );
    expect(await wrapper.getByText("Enter a name", { exact: true }).count()).toBe(0);
    expect(await field.getAttribute("aria-describedby")).toBe(`${id}-success ${id}-description`);
    await expect.poll(line).toBe(expected("--osechi-color-teal-8"));

    await field.fill("");
    await field.blur();
    await expect.poll(() => wrapper.getByText("Enter a name", { exact: true }).count()).toBe(1);
    await caption(
      browser,
      component,
      "The field is empty again: the error is back, alone, and the line is red.",
    );
    expect(await wrapper.getByText("Looks good", { exact: true }).count()).toBe(0);
    await expect.poll(line).toBe(expected("--osechi-color-error"));

    await caption(
      browser,
      component,
      "The loading Input: its loader is half as wide as the section that holds it.",
    );
    const widths = await section
      .getByRole("textbox", { name: "Loading input", exact: true })
      .evaluate((input) => {
        const right = input.parentElement?.querySelector('[data-position="right"]');
        return [right, right?.firstElementChild].map((element) =>
          element ? Number.parseFloat(getComputedStyle(element).width) : 0,
        );
      });
    expect(widths[0]).toBeGreaterThan(0);
    expect(widths[1]).toBeCloseTo((widths[0] ?? 0) / 2, 1);
  });
});
