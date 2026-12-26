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
          top: Math.round(top - clientHeight / 2),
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
    await caption(browser, component, "Back to top is pressed. The page is at its top again.");
    expect(await scrolled()).toBe(0);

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
    expect(await gaps()).toMatchObject({ top: 0, left: 16 });
    expect(await takesThePress()).toBe(true);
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
          left: Math.round(own.left - box.left - card.clientLeft),
          bottom: Math.round(box.bottom - own.bottom - card.clientTop),
          right: Math.round(box.right - own.right - card.clientLeft),
        };
      });

    await caption(browser, component, "Across the card: before (off). Ask us is in the corner.");
    const before = await gaps();
    expect(before.bottom).toBeCloseTo(0);
    expect(before.right).toBeCloseTo(0);
    expect(before.left).toBeGreaterThan(100);
    await section.getByRole("button", { name: "Across the card", exact: true }).click();
    await caption(browser, component, "Across the card: after (on). Ask us fills the bottom edge.");
    const after = await gaps();
    expect(after.bottom).toBeCloseTo(0);
    expect(after.right).toBeCloseTo(0);
    expect(after.left).toBeCloseTo(0);
  });
});
