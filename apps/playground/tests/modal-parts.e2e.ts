import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ModalPartsSection.tsx"));

const component = "Modal.Root";

describe("a modal built from its parts in a freshly hydrated page", () => {
  test("opens as a modal dialog its title names, with its overlay and its Close button, and closes by that button and by Escape", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal-parts", component);
    const page = playwrightPage(hydrated);
    const dialog = page.getByRole("dialog", { name: "Profile" });
    const content = page.locator("#modal-parts-portal [data-slot=dialog-content]");
    const isOpen = () => content.evaluate((node) => node.matches(":popover-open"));
    const opener = page.getByRole("button", { name: "Open profile" });
    const readout = page.getByText(/^The app records the profile as/);
    const nickname = page.locator("#modal-parts-portal input");

    await caption(browser, component, "Before (closed). The kept Nickname field is hidden.");
    expect(await isOpen()).toBe(false);
    expect(await nickname.count()).toBe(1);
    expect(await nickname.isVisible()).toBe(false);

    const closers: [string, () => Promise<void>][] = [
      [
        "its Close button",
        () => page.getByRole("button", { name: "Close profile", exact: true }).click(),
      ],
      ["the Escape key", () => page.keyboard.press("Escape")],
    ];
    for (const [way, close] of closers) {
      await opener.click();
      await expect.poll(isOpen).toBe(true);
      await caption(browser, component, `Close with ${way}: before (open).`);
      expect(await dialog.getAttribute("aria-modal")).toBe("true");
      expect(
        await content.evaluate((node) =>
          node.parentElement
            ?.querySelector("[data-slot=dialog-backdrop]")
            ?.matches(":popover-open"),
        ),
      ).toBe(true);
      expect(
        await page.getByRole("button", { name: "Close profile" }).getAttribute("data-size"),
      ).toBe("lg");
      await expect.poll(() => nickname.isVisible()).toBe(true);
      await expect.poll(() => readout.textContent()).toBe("The app records the profile as opened.");

      await close();
      await expect.poll(isOpen).toBe(false);
      await caption(browser, component, `Close with ${way}: after (closed).`);
      await expect.poll(() => readout.textContent()).toBe("The app records the profile as closed.");
    }
  });
});
