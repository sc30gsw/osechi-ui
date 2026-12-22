import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { test } from "#/tests/support/e2e-playground.ts";

describe("the focus trap of the Portal section in a freshly hydrated page", () => {
  test("a press on a button outside takes focus while Hold focus is off, and focus comes back while it is on", async ({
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
      "Hold focus: before (off). A press on After the trap puts focus on that button.",
    );
    await outside.click();
    await focusIsOn("After the trap", "Hold focus is off. After the trap was pressed.");

    await holdFocus.click();
    await caption(
      browser,
      "FocusTrap",
      "Hold focus: after (on). Focus moves into the box, and a press on After the trap brings it back there.",
    );
    await focusIsOn("First in the trap", "Hold focus was turned on.");
    await button("Second in the trap").focus();
    await outside.click();
    await focusIsOn("First in the trap", "Hold focus is on. After the trap was pressed.");

    await page.keyboard.press("Tab");
    await focusIsOn("Second in the trap", "Tab was pressed.");
    await page.keyboard.press("Tab");
    await focusIsOn("First in the trap", "Tab was pressed on the last button.");
    await page.keyboard.press("Shift+Tab");
    await focusIsOn("Second in the trap", "Shift+Tab was pressed on the first button.");

    await page.keyboard.press("Escape");
    await expect.poll(() => holdFocus.getAttribute("aria-pressed")).toBe("false");
    await caption(
      browser,
      "FocusTrap",
      "Hold focus: off again with Escape. A press on After the trap keeps focus there.",
    );
    await outside.click();
    await focusIsOn("After the trap", "Hold focus is off. After the trap was pressed.");
  });
});
