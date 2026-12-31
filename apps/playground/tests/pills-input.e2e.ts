import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/PillsInputSection.tsx"));

const component = "PillsInput";

describe("Pills and a text field in one box", () => {
  test("a press on the box or on a pill focuses the text field, Enter adds a pill, and Backspace in the empty field removes the last one", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "pills-input", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "pills-input");
    const box = section.getByTestId("guests");
    const field = section.getByRole("textbox", { name: "Guests", exact: true });
    const pills = () =>
      box.evaluate((root) =>
        [...root.querySelectorAll('[aria-label^="Remove "]')].map(
          (button) => button.parentElement?.textContent,
        ),
      );
    const hasFocus = () => field.evaluate((input) => input.matches(":focus"));

    await caption(browser, component, "Before: two pills and a text field in one box.");
    expect(await pills()).toEqual(["Aki", "Haru"]);
    await box.getByText("Aki", { exact: true }).click();
    await caption(browser, component, "A pill is pressed. The box shows the focus ring.");
    expect(await hasFocus()).toBe(true);

    await page.keyboard.type("Natsu");
    await page.keyboard.press("Enter");
    await caption(
      browser,
      component,
      "After Natsu and Enter: a third pill, and the field is empty.",
    );
    expect(await pills()).toEqual(["Aki", "Haru", "Natsu"]);
    expect(await field.inputValue()).toBe("");

    await page.keyboard.press("Backspace");
    await caption(browser, component, "Backspace in the empty field: the last pill is gone.");
    expect(await pills()).toEqual(["Aki", "Haru"]);

    for (const guest of ["Natsu", "Fuyu", "Sora"]) {
      await page.keyboard.type(guest);
      await page.keyboard.press("Enter");
    }
    await caption(browser, component, "Five pills: the box grows, and the error names the field.");
    expect(await field.getAttribute("aria-invalid")).toBe("true");
    await expect
      .poll(() => section.getByText("The table has four seats", { exact: true }).count())
      .toBe(1);

    await section.getByRole("button", { name: "Remove Aki", exact: true }).click();
    await caption(browser, component, "Aki's button is pressed. The error is gone.");
    expect(await pills()).toEqual(["Haru", "Natsu", "Fuyu", "Sora"]);
    expect(await field.getAttribute("aria-invalid")).toBe(null);
  });

  test("a text field that shows only with focus takes no room at rest", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "pills-input", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "pills-input");
    const field = section.getByRole("textbox", { name: "Guests", exact: true });
    const width = async () => (await sizeOf(field)).width;

    await section
      .getByRole("checkbox", { name: "Show the text field only with focus", exact: true })
      .click();
    await caption(browser, component, "Only with focus, at rest: two pills and no text field.");
    expect(await width()).toBe(1);
    await section.getByTestId("guests").getByText("Haru", { exact: true }).click();
    await caption(browser, component, "A pill is pressed: the text field comes, with focus.");
    expect(await width()).toBeGreaterThan(90);
  });

  test("a disabled text field dims its box, and a box with a hidden field answers a press and Enter", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "pills-input", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "pills-input");
    const field = section.getByRole("textbox", { name: "Guests", exact: true });
    const opacity = () =>
      section.getByTestId("guests").evaluate((box) => getComputedStyle(box).opacity);

    await caption(browser, component, "Close the guest list: before (off).");
    expect(await opacity()).toBe("1");
    await section.getByRole("checkbox", { name: "Close the guest list", exact: true }).click();
    await caption(browser, component, "Close the guest list: after (on). The box is dimmed.");
    expect(await field.isDisabled()).toBe(true);
    await expect.poll(opacity).toBe("0.5");

    await section.getByText("Table 1", { exact: true }).click();
    await caption(browser, component, "The box of Table is pressed: it goes on to table 2.");
    await expect.poll(() => section.getByText("Table 2", { exact: true }).count()).toBe(1);
    const hidden = section.getByRole("textbox", { name: "Table", exact: true });
    expect(await hidden.evaluate((input) => input.matches(":focus"))).toBe(true);
    await page.keyboard.press("Enter");
    await caption(browser, component, "Enter is pressed on Table: it goes on to table 3.");
    await expect.poll(() => section.getByText("Table 3", { exact: true }).count()).toBe(1);
  });
});
