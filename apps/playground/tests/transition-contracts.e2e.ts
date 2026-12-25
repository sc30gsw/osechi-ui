import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  lastHandler,
  sizeRadiusMotionNames,
  sizeRadiusMotionValues,
} from "#/src/sections/size-radius-motion-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/SizeRadiusMotionSection.tsx"));

const component = "Transition";
const { duration, exitDelay } = sizeRadiusMotionValues.waiting;

const section = sizeRadiusMotionValues.href.slice(1);

function partsOf(page: Page) {
  const inside = inSection(page, section);
  return {
    toggle: inside.getByRole("button", { name: sizeRadiusMotionNames.toggle, exact: true }),
    panel: inside.getByText(sizeRadiusMotionNames.waitingPanel, { exact: true }),
    handled: (name: string) => inside.getByText(lastHandler(name), { exact: true }),
  };
}

describe("a Transition with an exitDelay and an exitDuration of 0", () => {
  test("keeps its child's styles until the delay ends, hides it at once and calls both handlers, then slides it in", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, section, component);
    const { toggle, panel, handled } = partsOf(playwrightPage(hydrated));
    const styles = () =>
      panel.evaluate(({ style }) => [style.opacity, style.transform, style.transitionDuration]);
    const shown = ["1", "translateX(0px)", `${duration}ms`];

    await caption(
      browser,
      component,
      "Before: mounted is true. The panel that waits is shown in its in styles, and no handler ran.",
    );
    expect(await styles()).toEqual(shown);
    await expect.poll(() => handled(sizeRadiusMotionNames.noHandler).count()).toBe(1);

    await caption(
      browser,
      component,
      `Now: mounted turns false with exitDelay ${exitDelay} and exitDuration 0. The panel stays as it is for the delay, then goes at once.`,
    );
    await toggle.click();
    expect(await styles()).toEqual(shown);
    await expect.poll(() => panel.count()).toBe(0);
    await expect.poll(() => handled("onExited").count()).toBe(1);
    await caption(browser, component, "After: the panel is gone and onExit and onExited ran.");

    await caption(
      browser,
      component,
      `Now: mounted turns true again. The panel slides in over ${duration} ms.`,
    );
    await toggle.click();
    await expect.poll(() => handled("onEntered").count()).toBe(1);
    expect(await styles()).toEqual(shown);
    await caption(browser, component, "After: the panel is shown and onEnter and onEntered ran.");
  });

  test("does nothing and calls no handler when mounted flips back within the delay", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, section, component);
    const page = playwrightPage(hydrated);
    const { toggle, panel, handled } = partsOf(page);

    await caption(browser, component, "Before: the panel that waits is shown, and no handler ran.");
    await caption(
      browser,
      component,
      "Now: mounted turns false and back to true within the exitDelay.",
    );
    await toggle.click();
    await toggle.click();
    await page.waitForTimeout((exitDelay ?? 0) + 500);
    expect(await panel.count()).toBe(1);
    expect(await handled(sizeRadiusMotionNames.noHandler).count()).toBe(1);
    await caption(
      browser,
      component,
      "After: the panel that waits never moved, and still no handler ran.",
    );
  });
});
