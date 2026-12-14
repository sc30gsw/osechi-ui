import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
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

describe("a modal in a freshly hydrated page", { tags: ["ported"] }, () => {
  test("starts closed and opens as a modal over the page when the app asks", async ({
    browser,
    expected,
    screen,
  }) => {
    const dialog = located(screen, { role: "dialog", name: "Settings" });
    const opener = located(screen, { role: "button", name: "Open modal" });
    const readout = screen.getByText(/^The app records the modal as/);

    expect(await dialog.count()).toBe(0);

    await opener.click();

    await dialog.waitFor({ state: "visible" });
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
  });

  test("tells the app it closed, whichever way the user closed it", async ({ browser, screen }) => {
    const dialog = located(screen, { role: "dialog", name: "Settings" });
    const opener = located(screen, { role: "button", name: "Open modal" });
    const readout = screen.getByText(/^The app records the modal as/);
    const closers: [string, () => Promise<void>][] = [
      ["the Escape key", () => browser.keyboard.press("Escape")],
      [
        "the Close button",
        () => browser.locator('xpath=//*[@role="dialog"]//button[@aria-label="Close"]').click(),
      ],
      [
        "a press outside the dialog",
        async () => {
          await browser.mouse.move(2, 2);
          await browser.mouse.down();
          await browser.mouse.up();
        },
      ],
    ];

    for (const [, close] of closers) {
      await opener.click();
      await dialog.waitFor({ state: "visible" });

      await close();

      await dialog.waitFor({ state: "hidden" });
      await expect.poll(() => readout.textContent()).toBe("The app records the modal as closed.");
    }
  });

  test("stays open when the user presses inside it", async ({ browser, screen }) => {
    const dialog = located(screen, { role: "dialog", name: "Settings" });
    const opener = located(screen, { role: "button", name: "Open modal" });
    const readout = screen.getByText(/^The app records the modal as/);

    await opener.click();
    await dialog.waitFor({ state: "visible" });

    await browser
      .locator('xpath=//*[@role="dialog"]//p[normalize-space()="Modal content"]')
      .click();
    await browser.locator('xpath=//*[@role="dialog"]//input[@aria-label="Name"]').click();

    await expect(dialog).toBeVisible();
    await expect.poll(() => readout.textContent()).toBe("The app records the modal as opened.");
  });
});
