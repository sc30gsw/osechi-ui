import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ModalLooksSection.tsx"));

const component = "Modal";

function looksOn(hydrated: Browser) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, "modal-looks");
  const press = (button: string) =>
    section.getByRole("button", { name: button, exact: true }).click();
  const dialogOf = (label: string) => section.getByRole("dialog", { name: label, exact: true });
  return {
    page,
    press,
    open: async (opener: string, label: string) => {
      await press(opener);
      await dialogOf(label).waitFor();
      await settled(page);
      return dialogOf(label);
    },
    close: async (label: string) => {
      await page.keyboard.press("Escape");
      await dialogOf(label).waitFor({ state: "hidden" });
    },
  };
}

describe("the looks of a Modal in a freshly hydrated page", () => {
  test("looks change where the Modal is and how it is drawn", async ({ browser, hydrated }) => {
    await focusOn(browser, "modal-looks", component, [], "bottom");
    const { press, open, close } = looksOn(hydrated);
    const label = "Preferences";
    const show = () => open("Open preferences", label);
    const look = async () =>
      (await show()).evaluate((node) => {
        const body = node.querySelector(".osechi-ModalBody-root");
        const button = node.querySelector("button");
        if (body === null || button === null) throw new Error("The Modal misses a part.");
        return {
          top: Math.round(node.getBoundingClientRect().top),
          shadow: getComputedStyle(node).boxShadow,
          padding: Number.parseFloat(getComputedStyle(body).paddingInlineStart),
          corners: getComputedStyle(button).borderRadius,
        };
      });

    const before = await look();
    await caption(browser, component, "Before: in the middle, with its own padding and shadow.");
    expect(before.padding).toBe(24);
    await close(label);

    const names = ["Below the top", "Wide padding", "Small shadow", "Round Close button"];
    for (const name of names) await press(name);
    const after = await look();
    await caption(browser, component, `${names.join(", ")}: after (on).`);
    expect(after.top).toBe(40);
    expect(after.padding).toBe(40);
    expect(after.shadow).not.toBe(before.shadow);
    expect(after.corners).not.toBe(before.corners);
    await close(label);
  });

  test("a Modal as wide as its content grows with it", async ({ browser, hydrated }) => {
    await focusOn(browser, "modal-looks", component, [], "bottom");
    const { open } = looksOn(hydrated);
    const dialog = await open("Open the growing modal", "As wide as its content");
    const width = () => dialog.evaluate((node) => node.getBoundingClientRect().width);
    await caption(browser, component, 'size="auto": before. One column.');
    const before = await width();
    const add = dialog.getByRole("button", { name: "Add a column", exact: true });
    for (let presses = 0; presses < 6; presses += 1) await add.click();
    await caption(browser, component, 'size="auto": after six more columns. It is wider.');
    expect(await width()).toBeGreaterThan(before);
  });

  test("a Modal fills a narrow page only, and follows it while it is open", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal-looks", component, [], "bottom");
    const { page, open } = looksOn(hydrated);
    const dialog = await open("Open the modal that fills a phone", "Fills a phone");
    const fills = () =>
      dialog.evaluate(
        (node) => Math.round(node.getBoundingClientRect().width * 100) / 100 === window.innerWidth,
      );
    await caption(browser, component, "Wide page: before. The Modal is in the middle.");
    expect(await fills()).toBe(false);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(fills).toBe(true);
    await caption(browser, component, "Narrow page: after. The Modal fills it.");
  });

  test("the scrollbar of a scroll area in a Modal is over its header", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal-looks", component, [], "bottom");
    const { page, open } = looksOn(hydrated);
    const dialog = await open("Open the modal with a scroll area", "Terms");
    await dialog.hover();
    const bar = dialog.locator(".osechi-ScrollAreaAutosize-scrollbar[data-orientation=vertical]");
    await bar.waitFor();
    await settled(page);
    await caption(browser, component, "The scrollbar starts at the top, over the header.");
    expect(
      await bar.evaluate((node) => {
        const { left, width, top } = node.getBoundingClientRect();
        return node.contains(document.elementFromPoint(left + width / 2, top + 20));
      }),
    ).toBe(true);
  });

  test("two Modals that a stack names draw one dim layer between them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal-looks", component, [], "bottom");
    const { page, open, close } = looksOn(hydrated);
    const dimLayers = () =>
      inSection(page, "modal-looks").evaluate(
        (node) =>
          [...node.querySelectorAll("[data-slot=dialog-backdrop]")].filter((layer) =>
            layer.checkVisibility({ visibilityProperty: true }),
          ).length,
      );
    await open("Open the draft", "Draft");
    await caption(browser, component, "One Modal: before. One dim layer.");
    expect(await dimLayers()).toBe(1);
    await open("Throw it away", "Throw the draft away?");
    await caption(browser, component, "Two Modals: after. Still one dim layer.");
    expect(await dimLayers()).toBe(1);
    await close("Throw the draft away?");
    await close("Draft");
  });
});
