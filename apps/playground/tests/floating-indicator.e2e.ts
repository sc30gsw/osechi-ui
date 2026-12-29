import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/FloatingIndicatorSection.tsx"));

type Look = {
  readonly rendered: boolean;
  readonly visible: boolean;
  readonly over: string;
  readonly duration: string;
};

function lookOfIndicator(): Look {
  const indicator = document.querySelector<HTMLElement>("[data-testid=floating-indicator-live]");
  if (indicator === null) return { rendered: false, visible: false, over: "", duration: "" };
  const box = indicator.getBoundingClientRect();
  const controls = document.querySelectorAll<HTMLElement>(
    "[data-testid=floating-indicator-parent] button",
  );
  const over = [...controls].find((control) => {
    const at = control.getBoundingClientRect();
    return (["left", "top", "width", "height"] as const).every(
      (side) => Math.abs(at[side] - box[side]) < 1,
    );
  });
  return {
    rendered: true,
    visible: indicator.checkVisibility({ visibilityProperty: true }),
    over: over?.textContent ?? "between two",
    duration: getComputedStyle(indicator).transitionDuration,
  };
}

describe("FloatingIndicator in a freshly hydrated page", () => {
  test("the indicator slides to the range that is chosen, and follows it through each switch, checked off and then on", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "floating-indicator", "FloatingIndicator");
    const section = inSection(playwrightPage(hydrated), "floating-indicator");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const look = () => browser.evaluate(lookOfIndicator);
    const liesOver = (name: string) => expect.poll(async () => (await look()).over).toBe(name);
    const slides = () => section.getByTestId("floating-indicator-slides").innerText();
    const say = (words: string) => caption(browser, "FloatingIndicator", words);

    await say("Before: Day is chosen, and the indicator is under it. No slide has started.");
    await liesOver("Day");
    expect(await slides()).toBe("Slides started: 0, ended: 0");
    await press("Month");
    await say("After: Month is chosen. The indicator has slid under it, once.");
    await liesOver("Month");
    await expect.poll(slides).toBe("Slides started: 1, ended: 1");

    await say("A slide of 2 seconds: before (off). A slide takes 150 ms.");
    expect((await look()).duration).toBe("0.15s");
    await press("A slide of 2 seconds");
    expect((await look()).duration).toBe("2s");
    await press("Day");
    await liesOver("between two");
    await say("A slide of 2 seconds: after (on). The indicator is on its way, then under Day.");
    await liesOver("Day");
    await expect.poll(slides).toBe("Slides started: 2, ended: 2");
    await press("A slide of 2 seconds");

    await say("A longer first label: before (off). The indicator is as wide as Day.");
    await liesOver("Day");
    await press("A longer first label");
    await say("A longer first label: after (on). It has grown with the label, without a slide.");
    await liesOver("Wednesday, today");
    expect(await slides()).toBe("Slides started: 2, ended: 2");
    await press("A longer first label");
    await liesOver("Day");

    await say("The first range last: before (off). Day comes first.");
    await press("The first range last");
    await say("The first range last: after (on). Day is last, and the indicator slid with it.");
    await liesOver("Day");
    await expect.poll(slides).toBe("Slides started: 3, ended: 3");
    await press("The first range last");
    await liesOver("Day");

    await press("Whole year");
    await liesOver("Whole year");
    await say("Narrow, on several rows: before (off). The ranges are on one row.");
    await press("Narrow, on several rows");
    await say("Narrow, on several rows: after (on). The indicator is on the last row.");
    await liesOver("Whole year");
    await press("Narrow, on several rows");
    await liesOver("Whole year");

    await say("The page from right to left: before (off). Whole year is on the right.");
    await press("The page from right to left");
    await say(
      "The page from right to left: after (on). Whole year is on the left, and so is the indicator.",
    );
    await liesOver("Whole year");
    await press("The page from right to left");
    await liesOver("Whole year");

    await say("Nothing chosen: before (off). The indicator is under Whole year.");
    expect((await look()).rendered).toBe(true);
    await press("Nothing chosen");
    await say("Nothing chosen: after (on). There is no indicator.");
    expect((await look()).rendered).toBe(false);
    const before = await slides();
    await press("Nothing chosen");
    await say("Nothing chosen: off again. The indicator is back under Whole year without a slide.");
    await liesOver("Whole year");
    expect(await slides()).toBe(before);

    await say("Hidden: before (off). The ranges are shown.");
    await press("Hidden");
    await say("Hidden: after (on). The ranges and the indicator are gone.");
    expect((await look()).visible).toBe(false);
    await press("Hidden");
    await say("Hidden: off again. The indicator is under Whole year without a slide.");
    await liesOver("Whole year");
    expect(await slides()).toBe(before);
  });

  test("an indicator that waits for its parent is hidden until the parent has grown, over an element that a plain variable holds", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "floating-indicator", "FloatingIndicator");
    const section = inSection(playwrightPage(hydrated), "floating-indicator");
    const indicator = section.getByTestId("floating-indicator-waiting");
    const target = section.getByTestId("floating-indicator-growing-target");

    await caption(browser, "FloatingIndicator", "Before: the parent is small, with no indicator.");
    expect(await indicator.isVisible()).toBe(false);
    await section.getByRole("button", { name: "Grow the second one", exact: true }).click();
    await expect.poll(() => indicator.isVisible()).toBe(true);
    await caption(browser, "FloatingIndicator", "After: it has grown, and the indicator is shown.");
    const [box, over] = [await indicator.boundingBox(), await target.boundingBox()];
    expect(Math.abs((box?.x ?? 0) - (over?.x ?? 1000))).toBeLessThan(1);
    expect(Math.abs((box?.width ?? 0) - (over?.width ?? 1000))).toBeLessThan(1);
  });
});
