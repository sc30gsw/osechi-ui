import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/PortalSection.tsx"));

describe("the focus trap of the Portal section in a freshly hydrated page", () => {
  test("Tab stays in the box while Hold focus is on, a press on a button outside takes focus out of it, and with Hold focus off Tab leaves the box", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "portal", "FocusTrap");
    const page = playwrightPage(hydrated);
    const button = (name: string) =>
      inSection(page, "portal").getByRole("button", { name, exact: true });
    const holdFocus = button("Hold focus");
    const outside = button("After the trap");
    const focusedLabel = () => page.evaluate(() => document.activeElement?.textContent);
    const focusIsOn = async (label: string, how: string) => {
      await expect.poll(focusedLabel).toBe(label);
      await caption(browser, "FocusTrap", `${how} Focus is now on: ${await focusedLabel()}.`);
    };

    await caption(
      browser,
      "FocusTrap",
      "Hold focus: before (off). Tab from the last button of the box leaves the box.",
    );
    await button("Second in the trap").click();
    await page.keyboard.press("Tab");
    await focusIsOn("After the trap", "Tab was pressed on the last button.");

    await holdFocus.click();
    await caption(
      browser,
      "FocusTrap",
      "Hold focus: after (on). Focus moves into the box, and Tab and Shift+Tab stay in it.",
    );
    await focusIsOn("First in the trap", "Hold focus was turned on.");
    await page.keyboard.press("Tab");
    await focusIsOn("Second in the trap", "Tab was pressed.");
    await page.keyboard.press("Tab");
    await focusIsOn("First in the trap", "Tab was pressed on the last button.");
    await page.keyboard.press("Shift+Tab");
    await focusIsOn("Second in the trap", "Shift+Tab was pressed on the first button.");

    await outside.click();
    await focusIsOn("After the trap", "Hold focus is still on. After the trap was pressed.");
    await button("First in the trap").click();
    await page.keyboard.press("Shift+Tab");
    await focusIsOn(
      "Second in the trap",
      "The first button of the box was pressed, then Shift+Tab.",
    );

    await page.keyboard.press("Escape");
    await expect.poll(() => holdFocus.getAttribute("aria-pressed")).toBe("false");
    await caption(browser, "FocusTrap", "Hold focus: off again with Escape. Tab leaves the box.");
    await page.keyboard.press("Tab");
    await focusIsOn("After the trap", "Hold focus is off. Tab was pressed on the last button.");
  });
});
