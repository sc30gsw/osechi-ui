import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { toHundredths } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/ButtonStatesSection.tsx"));

const sectionId = "button-states";

describe("Button in a form and in a group in a freshly hydrated page", () => {
  test("a button that renderRoot returns does not submit its form, and one with type submit does", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, "Button");
    const form = inSection(playwrightPage(hydrated), sectionId).getByRole("form", {
      name: "Submits",
      exact: true,
    });
    const submits = form.getByRole("status");

    await caption(browser, "Button", "Before: no submit yet. The last count reads 0.");
    await form.getByRole("button", { name: "Returned button", exact: true }).click();
    await caption(
      browser,
      "Button",
      "After: a click on Returned button, which renderRoot returns. The count stays 0.",
    );
    expect(await submits.textContent()).toBe("0");
    await form.getByRole("button", { name: "Submit", exact: true }).click();
    await expect.poll(() => submits.textContent()).toBe("1");
    await caption(browser, "Button", "After: a click on Submit. The count reads 1.");
  });

  test("a compact Button.GroupSection is as high as the compact Buttons beside it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, "Button.GroupSection");
    const group = inSection(playwrightPage(hydrated), sectionId).getByRole("group", {
      name: "Compact counter",
      exact: true,
    });
    const heights = await group
      .locator("> *")
      .evaluateAll((kids) => kids.map((kid) => kid.getBoundingClientRect().height));

    expect(heights.map(toHundredths)).toEqual([40, 40, 40]);
    await caption(
      browser,
      "Button.GroupSection",
      'The second group has size="compact-lg": both buttons and the 42 between them are 40px high.',
    );
  });

  test("--section-bd gives a Button.GroupSection its whole border, and the group keeps the seams", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, "Button.GroupSection");
    const group = inSection(playwrightPage(hydrated), sectionId).getByRole("group", {
      name: "Dashed counter",
      exact: true,
    });
    const border = await group.getByText("42", { exact: true }).evaluate((section) => {
      const { borderTopWidth, borderTopStyle, borderTopColor, borderLeftWidth } =
        getComputedStyle(section);
      return [borderTopWidth, borderTopStyle, borderTopColor, borderLeftWidth];
    });

    expect(border).toEqual(["4px", "dashed", "rgb(255, 0, 0)", "1px"]);
    await caption(
      browser,
      "Button.GroupSection",
      'The third group gives its 42 a --section-bd of "4px dashed red": red and dashed above and below, 1px where it meets the buttons.',
    );
  });
});
