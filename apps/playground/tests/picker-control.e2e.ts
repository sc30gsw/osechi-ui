import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  pickerControlNames,
  pickerControlSectionId,
  pickerControlSettings,
} from "#/src/sections/picker-control-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/PickerControlSection.tsx"));

const component = "PickerControl";

describe("the PickerControl section in a freshly hydrated page", () => {
  test("a press selects a PickerControl and tells it to assistive technology, and a second press clears it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, pickerControlSectionId, component);
    const month = inSection(playwrightPage(hydrated), pickerControlSectionId).getByRole("button", {
      name: pickerControlNames.chosen,
    });

    await caption(browser, component, "Before: March is not selected.");
    expect(await month.getAttribute("aria-pressed")).toBe("false");

    await month.click();
    await caption(browser, component, "After: one press selects March, which fills with blue.");
    await expect.poll(() => month.getAttribute("aria-pressed")).toBe("true");
    expect(await month.getAttribute("data-selected")).toBe("");

    await month.click();
    await expect.poll(() => month.getAttribute("aria-pressed")).toBe("false");
  });

  test("the app's own class and a style prop win over the look of a PickerControl", async ({
    browser,
    hydrated,
    expected,
  }) => {
    await focusOn(browser, pickerControlSectionId, component);
    const section = inSection(playwrightPage(hydrated), pickerControlSectionId);
    const styleOf = (name: string, property: string) =>
      section
        .getByRole("button", { name })
        .evaluate((month, read) => getComputedStyle(month).getPropertyValue(read), property);

    await caption(browser, component, "August has the page's own red class and padding.");
    expect(await styleOf(pickerControlNames.own, "background-color")).toBe("oklch(0.58 0.22 20)");
    expect(await styleOf(pickerControlNames.own, "padding-left")).toBe(
      expected("--osechi-spacing-md"),
    );
    expect(await styleOf(pickerControlNames.chosen, "padding-left")).toBe("0px");
  });

  test("a range read from right to left rounds the right corners of its first PickerControl and the left corners of its last", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, pickerControlSectionId, component);
    const square = await inSection(playwrightPage(hydrated), pickerControlSectionId)
      .getByRole("group", { name: pickerControlNames.rightToLeft })
      .getByRole("button")
      .evaluateAll((months) =>
        months.map((month) => {
          const { borderTopLeftRadius, borderTopRightRadius } = getComputedStyle(month);
          return [borderTopLeftRadius === "0px", borderTopRightRadius === "0px"];
        }),
      );

    await caption(browser, component, "The range runs from right to left, with square inner ends.");
    expect(square).toEqual([
      [true, false],
      [true, true],
      [false, true],
    ]);
  });

  for (const { name, changes } of pickerControlSettings) {
    test(`${name} changes the look of a PickerControl when it is switched on, and gives the look back when it is switched off`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, pickerControlSectionId, component);
      const settings = inSection(playwrightPage(hydrated), pickerControlSectionId).getByRole(
        "group",
        { name: pickerControlNames.settings },
      );
      const setting = settings.getByRole("checkbox", { name, exact: true });
      const month = settings.getByRole("button", { name: pickerControlNames.tried });
      const look = () =>
        month.evaluate((node, read) => getComputedStyle(node).getPropertyValue(read), changes);

      const off = await look();
      await caption(browser, component, `Before: ${name} is off, and ${changes} is ${off}.`);
      await setting.check();
      await expect.poll(look).not.toBe(off);
      await caption(browser, component, `After: ${name} is on, and ${changes} is ${await look()}.`);
      await setting.uncheck();
      await expect.poll(look).toBe(off);
    });
  }
});
