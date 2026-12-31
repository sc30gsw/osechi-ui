import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/AffixSection.tsx"));

const component = "Affix";

describe("Affix in a freshly hydrated page", () => {
  test("a button pinned to the window stays while the page scrolls, and each prop moves it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "affix", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "affix");
    const pinned = inSection(page, "affix-portal").getByTestId("affix-in-window");
    const back = pinned.getByRole("button", { name: "Back to top", exact: true });
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const gaps = () =>
      pinned.evaluate((root) => {
        const { top, left, bottom, right } = root.getBoundingClientRect();
        const { clientWidth, clientHeight } = document.documentElement;
        return {
          belowTheMiddle: Math.round(top - clientHeight / 2),
          left: Math.round(left),
          bottom: Math.round(clientHeight - bottom),
          right: Math.round(clientWidth - right),
        };
      });
    const takesThePress = () =>
      back.evaluate((button) => {
        const { left, top, width, height } = button.getBoundingClientRect();
        return button.contains(document.elementFromPoint(left + width / 2, top + height / 2));
      });
    const scrolled = () => page.evaluate(() => window.scrollY);

    await caption(browser, component, "Pin to the window: before (off). No button in the corner.");
    expect(await pinned.count()).toBe(0);
    await toggle("Pin to the window");
    await caption(
      browser,
      component,
      "Pin to the window: after (on). Back to top is 20 pixels from the bottom right corner.",
    );
    await back.waitFor();
    expect(await gaps()).toMatchObject({ bottom: 20, right: 20 });
    expect(await section.getByTestId("affix-in-window").count()).toBe(0);

    await page.evaluate(() => window.scrollTo({ top: 400 }));
    await caption(browser, component, "The page is scrolled down. The button has not moved.");
    expect(await scrolled()).toBe(400);
    expect(await gaps()).toMatchObject({ bottom: 20, right: 20 });
    await back.click();
    await expect.poll(scrolled).toBe(0);
    await caption(browser, component, "Back to top is pressed. The page is at its top again.");

    await caption(
      browser,
      component,
      "Under the notice: before (off). The button lies over the notice.",
    );
    expect(await takesThePress()).toBe(true);
    await toggle("Under the notice");
    await caption(
      browser,
      component,
      "Under the notice: after (on). A zIndex of 1 puts the button behind the notice.",
    );
    expect(await takesThePress()).toBe(false);

    await caption(browser, component, "Halfway down on the left: before (off).");
    await toggle("Halfway down on the left");
    await caption(
      browser,
      component,
      "Halfway down on the left: after (on). The button lets go of the corner and moves there.",
    );
    expect(await gaps()).toMatchObject({ belowTheMiddle: 0, left: 16 });
    expect(await takesThePress()).toBe(true);
  });

  test("a button in the corner keeps clear of a notch and of the home indicator, on the side each is on", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "affix", component);
    const page = playwrightPage(hydrated);
    const covered =
      browser.name === "chromium"
        ? { top: 10, left: 44, bottom: 34, right: 12 }
        : { top: 0, left: 0, bottom: 0, right: 0 };
    if (browser.name === "chromium") {
      const session = await page.context().newCDPSession(page);
      await session.send("Emulation.setSafeAreaInsetsOverride", { insets: covered });
    }
    const section = inSection(page, "affix");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const pinned = inSection(page, "affix-portal").getByTestId("affix-in-window");
    const gaps = () =>
      pinned.evaluate((root) => {
        const { top, left, bottom, right } = root.getBoundingClientRect();
        const { clientWidth, clientHeight } = document.documentElement;
        return {
          belowTheMiddle: Math.round(top - clientHeight / 2),
          left: Math.round(left),
          bottom: Math.round(clientHeight - bottom),
          right: Math.round(clientWidth - right),
        };
      });

    await toggle("Pin to the window");
    await caption(browser, component, "Clear of the notch: before (off). 20 pixels from the edge.");
    expect(await gaps()).toMatchObject({ bottom: 20, right: 20 });
    await toggle("Clear of the notch");
    await caption(browser, component, "Clear of the notch: after (on). The covered part is added.");
    expect(await gaps()).toMatchObject({ bottom: 20 + covered.bottom, right: 20 + covered.right });
    await page.evaluate(() => (document.documentElement.dir = "rtl"));
    await caption(browser, component, "Right to left: the button is at the left, past the notch.");
    expect(await gaps()).toMatchObject({ bottom: 20 + covered.bottom, left: 20 + covered.left });
    await toggle("Halfway down on the left");
    await caption(browser, component, "Its left is now the right edge, where less is covered.");
    expect(await gaps()).toMatchObject({
      belowTheMiddle: covered.top,
      right: 16 + covered.right,
    });
    await page.evaluate(() => (document.documentElement.dir = "ltr"));
    await caption(browser, component, "Left to right again: the button is past the notch.");
    expect(await gaps()).toMatchObject({ belowTheMiddle: covered.top, left: 16 + covered.left });
  });

  test("an Affix rendered in place keeps to the corner of its card, and two opposite sides stretch it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "affix", component);
    const section = inSection(playwrightPage(hydrated), "affix");
    const gaps = () =>
      section.getByTestId("affix-card").evaluate((card) => {
        const root = card.querySelector("[data-testid=affix-in-card]");
        if (root === null) throw new Error("The card holds no Affix.");
        const own = root.getBoundingClientRect();
        const box = card.getBoundingClientRect();
        return {
          left: Math.round(own.left - box.left - card.clientLeft) + 0,
          bottom: Math.round(box.bottom - own.bottom - card.clientTop) + 0,
          right: Math.round(box.right - own.right - card.clientLeft) + 0,
        };
      });

    await caption(browser, component, "Across the card: before (off). Ask us is in the corner.");
    const before = await gaps();
    expect(before).toMatchObject({ bottom: 0, right: 0 });
    expect(before.left).toBeGreaterThan(100);
    await section.getByRole("button", { name: "Across the card", exact: true }).click();
    await caption(browser, component, "Across the card: after (on). Ask us fills the bottom edge.");
    expect(await gaps()).toEqual({ left: 0, bottom: 0, right: 0 });
  });

  test("a button that waits for the scroll slides in once the page is scrolled and leaves at its top", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "affix", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "affix");
    const back = inSection(page, "affix-portal").getByRole("button", {
      name: "Back to top",
      exact: true,
    });
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();

    await toggle("Pin to the window");
    await page.evaluate(() => window.scrollTo({ top: 0 }));
    await caption(browser, component, "Only once scrolled: before (off). The button is there.");
    expect(await back.count()).toBe(1);
    await toggle("Only once scrolled");
    await page.evaluate(() => window.scrollTo({ top: 0 }));
    await expect.poll(() => back.count()).toBe(0);
    await caption(browser, component, "Only once scrolled: after (on). No button at the top.");
    await page.evaluate(() => window.scrollTo({ top: 300 }));
    await expect.poll(() => back.count()).toBe(1);
    await caption(browser, component, "The page is scrolled down. The button slides in.");
    await back.click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect.poll(() => back.count()).toBe(0);
    await caption(browser, component, "The button is pressed. The page is at its top without it.");
  });
});
