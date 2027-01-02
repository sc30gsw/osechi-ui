import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "SkipLink";
const test = base.extend(showsOnly("../src/sections/SkipLinkSection.tsx"));

describe("a page with a menu before its orders", () => {
  test("a link comes in on Tab, and Enter takes the focus past the menu", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "skip-link", component, [], "bottom");
    const page = playwrightPage(hydrated);
    const section = inSection(page, "skip-link");
    const link = section.getByRole("link", { name: "Skip to the orders", exact: true });
    const orders = section.getByRole("region", { name: "Orders", exact: true });
    const add = section.getByRole("button", { name: "Add an order", exact: true });
    const hasFocus = (of: typeof link) =>
      of.evaluate((element) => element === document.activeElement);
    const isInSight = () => link.evaluate((root) => getComputedStyle(root).clipPath === "none");
    const settled = () =>
      link.evaluate((root) =>
        Promise.all(root.getAnimations().map(({ finished }) => finished)).then(() => null),
      );
    const toTheStart = () =>
      section.getByTestId("skip-link-start").evaluate((start) => start.focus());
    const address = await page.evaluate(() => window.location.href);

    await toTheStart();
    const shownLink = section.locator('[class*="SkipLink-root"]:focus');
    const steps = { image: "skips", parts: [shownLink, orders] };
    await caption(browser, component, "Tab を押す前：上の端に、リンクはまだ見えない。", steps);
    expect(await isInSight()).toBe(false);

    await hydrated.keyboard.press("Tab");
    await expect.poll(isInSight).toBe(true);
    await settled();
    expect(await hasFocus(link)).toBe(true);
    await caption(browser, component, "Tab を押した後：リンクが上から出てきた。", steps);

    await hydrated.keyboard.press("Enter");
    expect(await hasFocus(orders)).toBe(true);
    expect(await isInSight()).toBe(false);
    expect(await page.evaluate(() => window.location.href)).toBe(address);
    await expect
      .poll(() =>
        orders.evaluate((element) => Math.abs(Math.round(element.getBoundingClientRect().top))),
      )
      .toBe(0);
    await caption(
      browser,
      component,
      "Enter を押した後：メニューを飛ばして注文の先頭へ移り、リンクは消えた。",
      steps,
    );

    const next = { image: "goes-on", parts: [orders, add] };
    await caption(browser, component, "もう一度 Tab を押す前：フォーカスは注文の枠にある。", next);
    await hydrated.keyboard.press("Tab");
    expect(await hasFocus(add)).toBe(true);
    expect(await orders.getAttribute("tabindex")).toBe(null);
    await caption(
      browser,
      component,
      "Tab を押した後：メニューではなく、注文の中のボタンへ進んだ。",
      next,
    );
  });

  test("the link goes where its target says now", async ({ browser, hydrated }) => {
    await focusOn(browser, "skip-link", component, [], "bottom");
    const section = inSection(playwrightPage(hydrated), "skip-link");
    const send = section.getByRole("button", {
      name: "Make the link skip to the help",
      exact: true,
    });
    const help = section.getByRole("region", { name: "Help", exact: true });
    const link = section.locator('[class*="SkipLink-root"]');

    const target = { image: "target", parts: [send, link] };
    await link.evaluate((root) => root.focus());
    await caption(browser, component, "行き先を変える前：リンクは注文へ飛ぶ。", target);
    expect(await link.getAttribute("href")).toBe("#skip-link-orders");
    await send.click();
    await link.evaluate((root) => root.focus());
    await caption(browser, component, "変えた後：リンクはヘルプへ飛ぶ。", target);
    expect(await link.getAttribute("href")).toBe("#skip-link-help");
    await hydrated.keyboard.press("Enter");
    expect(await help.evaluate((element) => element === document.activeElement)).toBe(true);
  });

  test("a mouse press on the link that Tab brought in goes to the orders too", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "skip-link", component, [], "bottom");
    const section = inSection(playwrightPage(hydrated), "skip-link");
    const link = section.getByRole("link", { name: "Skip to the orders", exact: true });
    const orders = section.getByRole("region", { name: "Orders", exact: true });

    const shownLink = section.locator('[class*="SkipLink-root"]:focus');
    const press = { image: "mouse", parts: [shownLink, orders] };
    await section.getByTestId("skip-link-start").evaluate((start) => start.focus());
    await hydrated.keyboard.press("Tab");
    await expect
      .poll(() => link.evaluate((root) => Math.round(root.getBoundingClientRect().top)))
      .toBe(16);
    await caption(browser, component, "押す前：Tab で出したリンクを、マウスで押す。", press);
    const width = () => link.evaluate((root) => root.getBoundingClientRect().width);
    const before = await width();
    await link.hover();
    await hydrated.mouse.down();
    await expect.poll(async () => (await width()) < before).toBe(true);
    await hydrated.mouse.up();
    expect(await orders.evaluate((element) => element === document.activeElement)).toBe(true);
    await caption(browser, component, "押した後：キーボードと同じく、注文の先頭へ移った。", press);
  });
});
