import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { test } from "#/tests/support/e2e-playground.ts";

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

    expect(heights).toEqual([40, 40, 40]);
    await caption(
      browser,
      "Button.GroupSection",
      'The second group has size="compact-lg": both buttons and the 42 between them are 40px high.',
    );
  });
});
