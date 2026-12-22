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

    await caption(
      browser,
      "FocusTrap",
      "Hold focus: before (off). A press on After the trap puts focus on that button.",
    );
    await outside.click();
    await expect.poll(focusedLabel).toBe("After the trap");

    await holdFocus.click();
    await caption(
      browser,
      "FocusTrap",
      "Hold focus: after (on). Focus moves to First in the trap, and a press on After the trap brings it back there.",
    );
    await expect.poll(focusedLabel).toBe("First in the trap");
    await button("Second in the trap").focus();
    await outside.click();
    await expect.poll(focusedLabel).toBe("First in the trap");

    await page.keyboard.press("Tab");
    await caption(browser, "FocusTrap", "Tab moves to Second in the trap.");
    expect(await focusedLabel()).toBe("Second in the trap");
    await page.keyboard.press("Tab");
    await caption(browser, "FocusTrap", "Tab on the last button goes back to First in the trap.");
    expect(await focusedLabel()).toBe("First in the trap");
    await page.keyboard.press("Shift+Tab");
    await caption(
      browser,
      "FocusTrap",
      "Shift+Tab on the first button goes to Second in the trap.",
    );
    expect(await focusedLabel()).toBe("Second in the trap");

    await page.keyboard.press("Escape");
    await expect.poll(() => holdFocus.getAttribute("aria-pressed")).toBe("false");
    await caption(
      browser,
      "FocusTrap",
      "Hold focus: off again with Escape. A press on After the trap keeps focus there.",
    );
    await outside.click();
    await expect.poll(focusedLabel).toBe("After the trap");
  });
});
