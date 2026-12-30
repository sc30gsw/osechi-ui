import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ModalLooksSection.tsx"));

const opener = "Open the terms to accept";

function termsOn(hydrated: Browser) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, "modal-looks");
  const dialog = section.getByRole("dialog", { name: "Terms to accept", exact: true });
  const header = dialog.locator("header");
  const footer = dialog.locator("footer");
  const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
  return {
    page,
    dialog,
    header,
    footer,
    accept: dialog.getByRole("button", { name: "Accept", exact: true }),
    press,
    opens: async () => {
      await press(opener);
      await dialog.waitFor();
      await settled(page);
    },
    scrollsTo: async (top: number) => {
      await dialog.evaluate((node, to) => {
        node.scrollTop = to;
      }, top);
      await expect.poll(() => dialog.evaluate((node) => node.scrollTop)).toBe(top);
    },
    inView: () =>
      dialog.evaluate((node) => {
        const page = node.getBoundingClientRect();
        return ["header", "footer"].map((part) => {
          const box = node.querySelector(part)?.getBoundingClientRect();
          return box !== undefined && box.top >= page.top - 1 && box.bottom <= page.bottom + 1;
        });
      }),
    fills: () =>
      dialog.evaluate((node) => {
        const { width, height } = node.getBoundingClientRect();
        return Math.round(width) === innerWidth && Math.round(height) === innerHeight;
      }),
  };
}

describe("the header and the footer of a Modal in a freshly hydrated page", () => {
  test("the header and the footer stay while the body scrolls, and its button closes the Modal", async ({
    browser,
    hydrated,
  }) => {
    const name = "Modal.Footer";
    await focusOn(browser, "modal-looks", name);
    const { dialog, header, footer, accept, opens, scrollsTo, inView } = termsOn(hydrated);
    const shown = { image: "sticky-parts", parts: [header, footer] };
    await opens();
    await caption(
      browser,
      name,
      "スクロール前：見出しが上に、Accept のボタンが下に見える。",
      shown,
    );
    expect(await inView()).toEqual([true, true]);
    await scrollsTo(400);
    await caption(
      browser,
      name,
      "スクロール後：本文だけが動き、見出しとボタンは同じ場所に残る。",
      shown,
    );
    expect(await inView()).toEqual([true, true]);
    await accept.click();
    await dialog.waitFor({ state: "hidden" });
  });

  test("with stickyHeader and stickyFooter off the header and the footer scroll with the body", async ({
    browser,
    hydrated,
  }) => {
    const name = "Modal.Root";
    await focusOn(browser, "modal-looks", name);
    const { dialog, header, footer, press, opens, scrollsTo, inView } = termsOn(hydrated);
    await press("Header scrolls away");
    await press("Footer scrolls away");
    await opens();
    await caption(browser, name, "スクロール前：見出しだけが見え、ボタンは本文の終わりにある。", {
      image: "scrolling-parts",
      parts: [header],
    });
    expect(await inView()).toEqual([true, false]);
    await scrollsTo(400);
    await caption(browser, name, "途中までスクロールした後：見出しもボタンも見えない。", {
      image: "scrolling-parts",
      parts: [dialog],
    });
    expect(await inView()).toEqual([false, false]);
    await dialog.evaluate((node) => node.scrollTo(0, node.scrollHeight));
    await expect.poll(inView).toEqual([false, true]);
    await caption(browser, name, "終わりまでスクロールした後：ボタンが見える。", {
      image: "scrolling-parts",
      parts: [footer],
    });
  });

  test("fullScreenBelow fills a phone-sized page and not a wide one, and follows the page while the Modal is open", async ({
    browser,
    hydrated,
  }) => {
    const name = "Modal.Root";
    await focusOn(browser, "modal-looks", name);
    const { page, dialog, opens, fills } = termsOn(hydrated);
    const shown = { image: "full-screen-below", parts: [dialog] };
    await opens();
    await caption(browser, name, "広いページ：Modal はページの中ほどに浮いている。", shown);
    expect(await fills()).toBe(false);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(fills).toBe(true);
    await settled(page);
    await caption(browser, name, "スマートフォンの幅：Modal はページ全体を覆う。", shown);
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect.poll(fills).toBe(false);
  });
});
