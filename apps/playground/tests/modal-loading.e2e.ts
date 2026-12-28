import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ModalLoadingSection.tsx"));

const component = "Modal";

describe("a modal whose content loads in a freshly hydrated page", () => {
  test("closes at once by its Close button and by Escape while the load that gives it a title runs", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal-loading", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "modal-loading");
    const portal = inSection(page, "modal-loading-portal");
    const dialog = portal.getByRole("dialog", { name: "Member", exact: true });
    const isOpen = () => dialog.isVisible();
    const readout = section.getByText(/^The app records the member as/);
    const load = portal.getByRole("button", { name: "Load history", exact: true });

    const closers: [string, () => Promise<void>][] = [
      [
        "its Close button",
        () => portal.getByRole("button", { name: "Close", exact: true }).click(),
      ],
      ["the Escape key", () => page.keyboard.press("Escape")],
    ];
    for (const [way, close] of closers) {
      await section.getByRole("button", { name: "Open member", exact: true }).click();
      await expect.poll(isOpen).toBe(true);
      await load.click();
      await expect.poll(() => load.getAttribute("data-loading")).not.toBe(null);
      await caption(browser, component, `Close with ${way}: before (open). The history loads.`);
      expect(await isOpen()).toBe(true);

      await close();
      await expect.poll(isOpen, { timeout: 2000 }).toBe(false);
      await caption(browser, component, `Close with ${way}: after (closed), with no wait.`);
      expect(await readout.textContent()).toBe("The app records the member as closed.");
    }
  });
});
