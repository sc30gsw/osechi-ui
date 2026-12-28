import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { modalValues } from "#/src/sections/modal-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { openHydrated, test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly, withParameter } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { pressOutside } from "#/tests/support/press-outside.ts";
import { settled } from "#/tests/support/settled.ts";

const test = base.extend(showsOnly("../src/sections/ModalSection.tsx"));

const component = "Modal";

function modalOn(hydrated: Browser, dialogIn = "modal-portal") {
  const page = playwrightPage(hydrated);
  const section = inSection(page, "modal");
  const place = inSection(page, dialogIn);
  const dialog = place.locator("[role=dialog]", { hasText: "Modal content" });
  const isOpen = () => dialog.evaluate((node) => node.matches(":popover-open"));
  const clickButton = (name: string) => section.getByRole("button", { name, exact: true }).click();
  return {
    page,
    dialog,
    overlay: dialog.locator("xpath=..").locator("[data-slot=dialog-backdrop]"),
    clickButton,
    open: async () => {
      await clickButton("Open modal");
      await expect.poll(isOpen).toBe(true);
      await settled(page);
    },
    close: async () => {
      await page.keyboard.press("Escape");
      await expect.poll(isOpen).toBe(false);
    },
    isOpen,
  };
}

describe("what a Modal shows and where it stands in a freshly hydrated page", () => {
  test("a long Modal scrolls under its header, and a scroll area of the app's own scrolls in its place", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component, [], "bottom");
    const { page, dialog, clickButton, open, close } = modalOn(hydrated);
    const headerTop = () =>
      dialog.evaluate(
        (node) =>
          (node.querySelector("header")?.getBoundingClientRect().top ?? 0) -
          node.getBoundingClientRect().top,
      );
    const scrolled = () => dialog.evaluate((node) => node.scrollTop);

    await clickButton("Long text");
    await open();
    await caption(browser, component, "Long text: before scrolling. The header is at the top.");
    const before = await headerTop();
    await dialog.hover();
    await page.mouse.wheel(0, 600);
    await expect.poll(scrolled).toBeGreaterThan(100);
    await caption(
      browser,
      component,
      "Long text: after scrolling. The header and its Close button stay at the top.",
    );
    expect(Math.abs((await headerTop()) - before)).toBeLessThan(2);
    await close();

    await clickButton("Own scroll area");
    await open();
    const area = dialog.locator("[data-scroll-area]");
    await area.hover();
    await page.mouse.wheel(0, 600);
    await expect.poll(() => area.evaluate((node) => node.scrollTop)).toBeGreaterThan(100);
    await caption(
      browser,
      component,
      "Own scroll area: after (on). The app's scroll area scrolls, and the Modal itself does not.",
    );
    expect(await scrolled()).toBe(0);
    expect(await dialog.evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0);
  });

  test("overlayProps give the overlay a colour, an opacity and a blur", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component, [], "bottom");
    const { overlay, clickButton, open, close } = modalOn(hydrated);
    const look = () =>
      overlay.evaluate((node) => {
        const { backdropFilter, backgroundColor } = getComputedStyle(node);
        return { backdropFilter, backgroundColor };
      });

    await open();
    const before = await look();
    await caption(browser, component, "Overlay look: before. The library's own dim layer.");
    expect(before.backdropFilter).toBe("none");
    await close();

    await clickButton("Red blurred overlay");
    await open();
    await caption(
      browser,
      component,
      "Overlay look: after. The page behind is red at 0.3 and blurred by 4 pixels.",
    );
    const after = await look();
    expect(after.backdropFilter).toBe("blur(4px)");
    expect(after.backgroundColor).not.toBe(before.backgroundColor);
  });

  test("a Modal without a label keeps its Close button, and with neither it has no header", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component, [], "bottom");
    const { page, dialog, clickButton, open, close } = modalOn(hydrated);
    const gapAtTheEnd = () =>
      dialog.evaluate((node) => {
        const edge = (selector: string) =>
          node.querySelector(selector)?.getBoundingClientRect().right ?? 0;
        return edge("header") - edge("header button");
      });

    await open();
    const gap = await gapAtTheEnd();
    await caption(browser, component, "Label: before. The heading and the Close button.");
    expect(await dialog.getByRole("heading").count()).toBe(1);
    await close();

    await clickButton("No label");
    await open();
    await caption(
      browser,
      component,
      "Label: after (none). No heading, and the Close button stays at the end of the header.",
    );
    expect(await dialog.getByRole("heading").count()).toBe(0);
    expect(Math.abs((await gapAtTheEnd()) - gap)).toBeLessThan(1);
    expect(
      await inSection(page, "modal-portal")
        .getByRole("dialog", { name: "Settings", exact: true })
        .count(),
    ).toBe(1);
    await close();

    await clickButton("Close button");
    await open();
    await caption(browser, component, "Neither a label nor a Close button: no header.");
    expect(await dialog.locator("header").count()).toBe(0);
  });

  test("opening puts focus on the element marked data-autofocus, also one Tab does not reach", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component, [], "bottom");
    const { page, dialog, clickButton, open, close } = modalOn(hydrated);
    const focused = () => page.evaluate(() => document.activeElement?.textContent?.trim() ?? "");

    await open();
    await caption(browser, component, "First focus: before. Focus is on the first control.");
    expect(await focused()).not.toBe("Read this note first");
    await close();

    await clickButton("Start on the note");
    await open();
    await expect.poll(focused).toBe("Read this note first");
    await caption(browser, component, "First focus: after. Focus is on the note.");
    expect(await dialog.evaluate((node) => node.getAttribute("aria-describedby"))).toBe(
      await dialog.evaluate(
        (node) => node.querySelector("[data-slot=dialog-description]")?.id ?? "no body",
      ),
    );
  });

  test("the Modal renders in its portal, outside its section, and in the section with withinPortal off, and closes in every way there", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal", component, [], "bottom");
    const portalled = modalOn(hydrated);
    const inside = modalOn(hydrated, "modal");

    await portalled.open();
    await caption(browser, component, "Within portal: before (on). It renders in its portal.");
    expect(await inside.dialog.count()).toBe(0);
    await portalled.close();

    await portalled.clickButton("Within portal");
    await inside.open();
    await caption(browser, component, "Within portal: after (off). It renders in its section.");
    expect(await portalled.dialog.count()).toBe(0);
    await inside.close();
    await inside.open();
    await pressOutside(inside.page);
    await expect.poll(inside.isOpen).toBe(false);
    await inside.open();
    await inside.dialog.getByRole("button", { name: "Close", exact: true }).click();
    await expect.poll(inside.isOpen).toBe(false);
  });

  test("a page whose Modal is open on load shows it once the page is hydrated, over the page and with focus in it", async ({
    app,
    browser,
    hydrated,
    pagePath,
  }) => {
    await openHydrated(app, browser, withParameter(pagePath, modalValues.openParameter));
    await focusOn(browser, "modal", component, [], "bottom");
    const { page, dialog, isOpen, close } = modalOn(hydrated);

    await expect.poll(isOpen).toBe(true);
    await expect
      .poll(() => dialog.evaluate((node) => node.contains(document.activeElement)))
      .toBe(true);
    await caption(browser, component, "Open on load: before. The page opened with the Modal.");
    await expect
      .poll(() =>
        inSection(page, "modal")
          .getByText(/^The app records the modal as/)
          .textContent(),
      )
      .toBe("The app records the modal as opened.");
    await close();
    await caption(browser, component, "Open on load: after. One Escape closed it.");
  });
});
