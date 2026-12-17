import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { settled } from "#/tests/support/settled.ts";

const component = "Modal";

describe("a modal in a freshly hydrated page", { tags: ["ported"] }, () => {
  test("starts closed, opens as a modal over the page, closes each way and stays open on a press inside", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const dialog = page.locator("[role=dialog]", { hasText: "Modal content" });
    const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
    const opener = page.getByRole("button", { name: "Open modal" });
    const readout = page.getByText(/^The app records the modal as/);
    const outside = async () => {
      const size = page.viewportSize();
      if (size === null) throw new Error("the page has no viewport.");
      await page.mouse.click(size.width - 6, size.height - 6);
    };

    await caption(browser, component, "Modal: before (closed). The page shows no dialog.");
    expect(await isOpen()).toBe(false);
    await expect.poll(() => readout.textContent()).toBe("The app records the modal as closed.");

    await opener.click();
    await expect.poll(isOpen).toBe(true);
    await caption(
      browser,
      component,
      "Modal: after (open). The dialog Settings is open over the page.",
    );
    expect(await dialog.getAttribute("aria-modal")).toBe("true");
    expect(
      await dialog.evaluate((node) =>
        node.parentElement?.querySelector("[data-slot=dialog-backdrop]")?.matches(":popover-open"),
      ),
    ).toBe(true);
    await expect.poll(() => page.getByRole("heading", { name: "Settings" }).isVisible()).toBe(true);
    await expect.poll(() => readout.textContent()).toBe("The app records the modal as opened.");

    await page.getByText("Modal content").click();
    await page.getByRole("textbox", { name: "Name" }).click();
    await caption(
      browser,
      component,
      "Press inside: after. The dialog stays open and the app still records opened.",
    );
    expect(await isOpen()).toBe(true);
    await expect.poll(() => readout.textContent()).toBe("The app records the modal as opened.");

    const closers: [string, () => Promise<void>][] = [
      ["the Escape key", () => page.keyboard.press("Escape")],
      ["the Close button", () => page.getByRole("button", { name: "Close", exact: true }).click()],
      ["a press outside the dialog", outside],
    ];
    for (const [way, close] of closers) {
      if (!(await isOpen())) {
        await opener.click();
        await expect.poll(isOpen).toBe(true);
      }
      await caption(browser, component, `Close with ${way}: before (open).`);
      await close();
      await expect.poll(isOpen).toBe(false);
      await caption(
        browser,
        component,
        `Close with ${way}: after (closed). The app records closed.`,
      );
      await expect.poll(() => readout.textContent()).toBe("The app records the modal as closed.");
    }
  });

  test("the open dialog takes its colours, border and radius from their own tokens", async ({
    browser,
    expected,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const dialog = page.locator("[role=dialog]", { hasText: "Modal content" });
    const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
    const styleOfDialog = (property: string) =>
      dialog.evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), property);

    await caption(
      browser,
      component,
      "Tokens: before (closed). Each colour token is set to a sentinel colour of its own, so the page is painted in them.",
    );
    expect(await isOpen()).toBe(false);
    await page.getByRole("button", { name: "Open modal" }).click();
    await expect.poll(isOpen).toBe(true);
    await caption(
      browser,
      component,
      "Tokens: after (open). The dialog's background, text, border, radius and dim layer each show the sentinel of their own token.",
    );
    expect(await styleOfDialog("background-color")).toBe(expected("--osechi-color-body"));
    expect(await styleOfDialog("color")).toBe(expected("--osechi-color-text"));
    expect(await styleOfDialog("border-top-color")).toBe(expected("--osechi-color-border"));
    expect(await styleOfDialog("border-top-left-radius")).toBe(expected("--osechi-radius-3xl"));
    expect(
      await dialog.evaluate((node) =>
        getComputedStyle(
          node.parentElement?.querySelector("[data-slot=dialog-backdrop]") ?? node,
        ).getPropertyValue("background-color"),
      ),
    ).toBe(expected("--osechi-color-backdrop"));
  });

  test("Escape closes the modal only while Escape closes is on", async ({ browser, hydrated }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const dialog = page.locator("[role=dialog]", { hasText: "Modal content" });
    const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
    const flip = () => page.getByRole("button", { name: "Escape closes", exact: true }).click();
    const open = () => page.getByRole("button", { name: "Open modal" }).click();

    await flip();
    await open();
    await expect.poll(isOpen).toBe(true);
    await page.keyboard.press("Escape");
    await caption(
      browser,
      component,
      "Escape closes: before (off). Escape leaves the dialog open.",
    );
    expect(await isOpen()).toBe(true);
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await expect.poll(isOpen).toBe(false);

    await flip();
    await open();
    await expect.poll(isOpen).toBe(true);
    await page.keyboard.press("Escape");
    await caption(browser, component, "Escape closes: after (on). Escape closes the dialog.");
    await expect.poll(isOpen).toBe(false);
  });

  test("a press outside closes the modal only while Press outside closes is on", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const dialog = page.locator("[role=dialog]", { hasText: "Modal content" });
    const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
    const flip = () =>
      page.getByRole("button", { name: "Press outside closes", exact: true }).click();
    const open = () => page.getByRole("button", { name: "Open modal" }).click();
    const outside = async () => {
      const size = page.viewportSize();
      if (size === null) throw new Error("the page has no viewport.");
      await page.mouse.click(size.width - 6, size.height - 6);
    };

    await flip();
    await open();
    await expect.poll(isOpen).toBe(true);
    await outside();
    await caption(
      browser,
      component,
      "Press outside closes: before (off). A press outside leaves the dialog open.",
    );
    expect(await isOpen()).toBe(true);
    await page.keyboard.press("Escape");
    await expect.poll(isOpen).toBe(false);

    await flip();
    await open();
    await expect.poll(isOpen).toBe(true);
    await outside();
    await caption(
      browser,
      component,
      "Press outside closes: after (on). A press outside closes the dialog.",
    );
    await expect.poll(isOpen).toBe(false);
  });

  test("the dialog holds a Close button only while Close button is on", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const dialog = page.locator("[role=dialog]", { hasText: "Modal content" });
    const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
    const closeButton = dialog.getByRole("button", { name: "Close", exact: true });
    const open = () => page.getByRole("button", { name: "Open modal" }).click();

    await page.getByRole("button", { name: "Close button", exact: true }).click();
    await open();
    await expect.poll(isOpen).toBe(true);
    await caption(
      browser,
      component,
      "Close button: before (off). The dialog has no Close button.",
    );
    expect(await closeButton.count()).toBe(0);
    await page.keyboard.press("Escape");
    await expect.poll(isOpen).toBe(false);

    await page.getByRole("button", { name: "Close button", exact: true }).click();
    await open();
    await expect.poll(isOpen).toBe(true);
    await caption(
      browser,
      component,
      "Close button: after (on). The dialog shows the Close button.",
    );
    expect(await closeButton.count()).toBe(1);
    await closeButton.click();
    await expect.poll(isOpen).toBe(false);
  });

  test("a dim layer covers the page only while Overlay is on", async ({ browser, hydrated }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const dialog = page.locator("[role=dialog]", { hasText: "Modal content" });
    const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
    const layer = dialog.locator("xpath=..").locator("[data-slot=dialog-backdrop]");
    const open = () => page.getByRole("button", { name: "Open modal" }).click();

    await page.getByRole("button", { name: "Overlay", exact: true }).click();
    await open();
    await expect.poll(isOpen).toBe(true);
    await caption(browser, component, "Overlay: before (off). The page behind is not dimmed.");
    expect(await layer.count()).toBe(0);
    await page.keyboard.press("Escape");
    await expect.poll(isOpen).toBe(false);

    await page.getByRole("button", { name: "Overlay", exact: true }).click();
    await open();
    await expect.poll(isOpen).toBe(true);
    await caption(browser, component, "Overlay: after (on). The page behind is dimmed.");
    expect(await layer.count()).toBe(1);
    expect(await layer.evaluate((node) => node.matches(":popover-open"))).toBe(true);
    expect(await layer.evaluate((node) => getComputedStyle(node).backgroundColor)).not.toBe(
      "rgba(0, 0, 0, 0)",
    );
  });

  test("focus stays in the open modal only while Trap focus is on", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const dialog = page.locator("[role=dialog]", { hasText: "Modal content" });
    const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
    const open = () => page.getByRole("button", { name: "Open modal" }).click();
    const tabAround = async () => {
      const visited: string[] = [];
      for (let press = 0; press < 5; press += 1) {
        await page.keyboard.press("Tab");
        visited.push(
          await page.evaluate(() =>
            document.activeElement !== null &&
            document.activeElement.closest("[role=dialog]") !== null
              ? "the dialog"
              : (document.activeElement?.textContent ?? "nothing"),
          ),
        );
      }
      return visited;
    };

    await page.getByRole("button", { name: "Trap focus", exact: true }).click();
    await open();
    await expect.poll(isOpen).toBe(true);
    const free = await tabAround();
    await caption(
      browser,
      component,
      "Trap focus: before (off). Tab reaches the Page behind button.",
    );
    expect(free).toContain("Page behind");
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    await expect.poll(isOpen).toBe(false);

    await page.getByRole("button", { name: "Trap focus", exact: true }).click();
    await open();
    await expect.poll(isOpen).toBe(true);
    const held = await tabAround();
    await caption(
      browser,
      component,
      "Trap focus: after (on). Five Tab presses never reach the Page behind button.",
    );
    expect(held).not.toContain("Page behind");
    expect(held).toContain("the dialog");
  });

  test("closing the modal returns focus to its opener only while Return focus is on", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const dialog = page.locator("[role=dialog]", { hasText: "Modal content" });
    const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
    const opener = page.getByRole("button", { name: "Open modal" });
    const focusedName = () => page.evaluate(() => document.activeElement?.textContent ?? "nothing");
    const openAndEscape = async () => {
      await opener.focus();
      await page.keyboard.press("Enter");
      await expect.poll(isOpen).toBe(true);
      await page.keyboard.press("Escape");
      await expect.poll(isOpen).toBe(false);
    };

    await page.getByRole("button", { name: "Return focus", exact: true }).click();
    await openAndEscape();
    await caption(
      browser,
      component,
      "Return focus: before (off). After closing, focus is not on Open modal.",
    );
    expect(await focusedName()).not.toBe("Open modal");

    await page.getByRole("button", { name: "Return focus", exact: true }).click();
    await openAndEscape();
    await caption(
      browser,
      component,
      "Return focus: after (on). After closing, focus is back on Open modal.",
    );
    expect(await focusedName()).toBe("Open modal");
  });

  test("the page behind is scroll-locked and the dialog aria-modal only while Lock scroll is on", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const dialog = page.locator("[role=dialog]", { hasText: "Modal content" });
    const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
    const open = () => page.getByRole("button", { name: "Open modal" }).click();
    const pageScrollLocked = () =>
      page.evaluate(() =>
        [document.documentElement, document.body].some((node) =>
          ["hidden", "clip"].includes(getComputedStyle(node).overflow),
        ),
      );
    const ariaModal = () => dialog.evaluate((node) => node.getAttribute("aria-modal"));

    await page.getByRole("button", { name: "Lock scroll", exact: true }).click();
    await open();
    await expect.poll(isOpen).toBe(true);
    await caption(
      browser,
      component,
      "Lock scroll: before (off). The page behind is not scroll-locked and the dialog is not aria-modal.",
    );
    expect(await pageScrollLocked()).toBe(false);
    expect(await ariaModal()).not.toBe("true");
    await page.keyboard.press("Escape");
    await expect.poll(isOpen).toBe(false);

    await page.getByRole("button", { name: "Lock scroll", exact: true }).click();
    await open();
    await expect.poll(isOpen).toBe(true);
    await caption(
      browser,
      component,
      "Lock scroll: after (on). The page behind is scroll-locked and the dialog is aria-modal.",
    );
    await expect.poll(pageScrollLocked).toBe(true);
    expect(await ariaModal()).toBe("true");
  });

  test("a closed modal keeps its content in the page only while Keep mounted is on", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const content = page.locator("[role=dialog] p");

    await page.getByRole("button", { name: "Keep mounted", exact: true }).click();
    await caption(
      browser,
      component,
      "Keep mounted: before (off). The closed modal's content is not in the page.",
    );
    expect(await content.count()).toBe(0);

    await page.getByRole("button", { name: "Keep mounted", exact: true }).click();
    await caption(
      browser,
      component,
      "Keep mounted: after (on). The closed modal keeps its content, hidden.",
    );
    await expect.poll(() => content.count()).toBe(1);
    expect(await content.isVisible()).toBe(false);
  });

  test(
    "Centered puts the dialog in the middle of the page, Full screen makes it fill the page, and the modal tells the app once each time it finished opening and closing",
    { tags: ["rule:modal-motion-on-presence"] },
    async ({ browser, hydrated }) => {
      await focusOn(browser, "modal", component);
      const page = playwrightPage(hydrated);
      const dialog = page.locator("[role=dialog]", { hasText: "Modal content" });
      const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
      const box = () =>
        dialog.evaluate((node) => {
          const { top, bottom, width } = node.getBoundingClientRect();
          return { above: top, below: innerHeight - bottom, width, pageWidth: innerWidth };
        });
      const finished = page.getByText(/^The modal finished opening/);
      const openAndSettle = async () => {
        await page.getByRole("button", { name: "Open modal" }).click();
        await expect.poll(isOpen).toBe(true);
        await settled(page);
      };
      const close = async () => {
        await page.keyboard.press("Escape");
        await expect.poll(isOpen).toBe(false);
      };

      expect(await finished.textContent()).toBe(
        "The modal finished opening 0 times and closing 0 times.",
      );
      await openAndSettle();
      await caption(
        browser,
        component,
        "Centered and Full screen: before (off). The dialog sits below the top of the page.",
      );
      const below = await box();
      expect(below.above).toBeLessThan(below.below);
      await expect
        .poll(() => finished.textContent())
        .toBe("The modal finished opening 1 times and closing 0 times.");
      await close();
      await expect
        .poll(() => finished.textContent())
        .toBe("The modal finished opening 1 times and closing 1 times.");

      await page.getByRole("button", { name: "Centered", exact: true }).click();
      await openAndSettle();
      await caption(
        browser,
        component,
        "Centered: after (on). The dialog sits in the middle of the page.",
      );
      const centred = await box();
      expect(Math.abs(centred.above - centred.below)).toBeLessThan(2);
      await close();

      await page.getByRole("button", { name: "Full screen", exact: true }).click();
      await openAndSettle();
      await caption(browser, component, "Full screen: after (on). The dialog fills the page.");
      const filled = await box();
      expect(filled.width).toBe(filled.pageWidth);
      expect(filled.above).toBe(0);
      await close();
      await expect
        .poll(() => finished.textContent())
        .toBe("The modal finished opening 3 times and closing 3 times.");
    },
  );
});
