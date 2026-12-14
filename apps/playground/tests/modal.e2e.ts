import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { located, test } from "#/tests/support/e2e-playground.ts";
import { evaluateThroughTheNumber, styleThroughTheNumber } from "#/tests/support/targets.ts";

type DialogState = {
  shown: boolean;
  modal: boolean;
  backdrop: string;
};

function inspectDialogNumbered(request: string[]): DialogState {
  const [attribute, number] = request;
  const find = (root: Document | ShadowRoot): Element | null => {
    const here = root.querySelector(`[${attribute}="${number}"]`);
    if (here !== null) return here;
    for (const element of root.querySelectorAll("*")) {
      const inside = element.shadowRoot === null ? null : find(element.shadowRoot);
      if (inside !== null) return inside;
    }
    return null;
  };
  const found = find(document);
  if (found === null) throw new Error(`no element carries ${attribute}="${number}".`);
  const backdrop = found.parentElement?.querySelector("[data-slot=dialog-backdrop]");
  if (!backdrop) throw new Error("the dialog has no backdrop beside it.");
  return {
    shown: found.matches(":popover-open") && backdrop.matches(":popover-open"),
    modal: found.getAttribute("aria-modal") === "true",
    backdrop: getComputedStyle(backdrop).backgroundColor,
  };
}

const component = "Modal";

describe("a modal in a freshly hydrated page", { tags: ["ported"] }, () => {
  test("starts closed, opens as a modal over the page, closes each way and stays open on a press inside", async ({
    browser,
    expected,
    hydrated,
    screen,
  }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const dialog = located(screen, { role: "dialog", name: "Settings" });
    const opener = located(screen, { role: "button", name: "Open modal" });
    const readout = screen.getByText(/^The app records the modal as/);
    const outside = async () => {
      const size = page.viewportSize();
      if (size === null) throw new Error("the page has no viewport.");
      await page.mouse.click(size.width - 6, size.height - 6);
    };

    await caption(browser, component, "Modal: before (closed). The page shows no dialog.");
    expect(await dialog.count()).toBe(0);
    await expect.poll(() => readout.textContent()).toBe("The app records the modal as closed.");

    await opener.click();
    await dialog.waitFor({ state: "visible" });
    await caption(
      browser,
      component,
      "Modal: after (open). The dialog Settings sits over a dimmed page.",
    );
    const state = await evaluateThroughTheNumber(browser, dialog, inspectDialogNumbered);
    expect(state.shown).toBe(true);
    expect(state.modal).toBe(true);
    await expect(screen.getByRole("heading", { name: "Settings" })).toBeVisible();
    expect(await styleThroughTheNumber(browser, dialog, "background-color")).toBe(
      expected("--osechi-color-body"),
    );
    expect(await styleThroughTheNumber(browser, dialog, "color")).toBe(
      expected("--osechi-color-text"),
    );
    expect(await styleThroughTheNumber(browser, dialog, "border-top-color")).toBe(
      expected("--osechi-color-border"),
    );
    expect(await styleThroughTheNumber(browser, dialog, "border-top-left-radius")).toBe(
      expected("--osechi-radius-md"),
    );
    expect(state.backdrop).toBe(expected("--osechi-color-backdrop"));
    await expect.poll(() => readout.textContent()).toBe("The app records the modal as opened.");

    await page.getByText("Modal content").click();
    await page.getByRole("textbox", { name: "Name" }).click();
    await caption(
      browser,
      component,
      "Press inside: after. The dialog stays open and the app still records opened.",
    );
    await expect(dialog).toBeVisible();
    await expect.poll(() => readout.textContent()).toBe("The app records the modal as opened.");

    const closers: [string, () => Promise<void>][] = [
      ["the Escape key", () => page.keyboard.press("Escape")],
      ["the Close button", () => page.getByRole("button", { name: "Close", exact: true }).click()],
      ["a press outside the dialog", outside],
    ];
    for (const [way, close] of closers) {
      if ((await dialog.count()) === 0) {
        await opener.click();
        await dialog.waitFor({ state: "visible" });
      }
      await caption(browser, component, `Close with ${way}: before (open).`);
      await close();
      await dialog.waitFor({ state: "hidden" });
      await caption(
        browser,
        component,
        `Close with ${way}: after (closed). The app records closed.`,
      );
      await expect.poll(() => readout.textContent()).toBe("The app records the modal as closed.");
    }
  });

  test("Escape closes the modal only while Escape closes is on", async ({ browser, hydrated }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const dialog = page.locator("[role=dialog]");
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
    const dialog = page.locator("[role=dialog]");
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

  test("the header holds a Close button only while Close button is on", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const dialog = page.locator("[role=dialog]");
    const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
    const closeButton = dialog.getByRole("button", { name: "Close", exact: true });
    const open = () => page.getByRole("button", { name: "Open modal" }).click();

    await page.getByRole("button", { name: "Close button", exact: true }).click();
    await open();
    await expect.poll(isOpen).toBe(true);
    await caption(
      browser,
      component,
      "Close button: before (off). The header has no Close button.",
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
      "Close button: after (on). The header shows the Close button.",
    );
    expect(await closeButton.count()).toBe(1);
    await closeButton.click();
    await expect.poll(isOpen).toBe(false);
  });

  test("a dim layer covers the page only while Overlay is on", async ({ browser, hydrated }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const dialog = page.locator("[role=dialog]");
    const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
    const layer = page.locator("[data-slot=dialog-backdrop]");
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
    const dialog = page.locator("[role=dialog]");
    const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
    const open = () => page.getByRole("button", { name: "Open modal" }).click();
    const tabAround = async () => {
      const visited: string[] = [];
      for (let press = 0; press < 5; press += 1) {
        await page.keyboard.press("Tab");
        visited.push(
          await page.evaluate(() =>
            document.activeElement?.closest("[role=dialog]") !== null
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
    const dialog = page.locator("[role=dialog]");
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

  test("the page behind stays usable only while Lock scroll is off", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component);
    const page = playwrightPage(hydrated);
    const dialog = page.locator("[role=dialog]");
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
      "Lock scroll: before (off). The page behind can scroll and the dialog is not aria-modal.",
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
      "Lock scroll: after (on). The page behind cannot scroll and the dialog is aria-modal.",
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
      "Keep mounted: before (off). The closed modal holds no content.",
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
});
