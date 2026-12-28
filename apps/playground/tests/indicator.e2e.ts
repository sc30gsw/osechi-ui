import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  indicatorButton,
  indicatorSectionId,
  type indicatorToggles,
} from "#/src/sections/indicator-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/IndicatorSection.tsx"));

const component = "Indicator";

describe("a count on a button", () => {
  test("shows a plus sign over its highest number, moves to another corner, turns square, takes a border and a pulse, and goes away when it is 0 or disabled", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, indicatorSectionId, component);
    const section = inSection(playwrightPage(hydrated), indicatorSectionId);
    const flip = (name: (typeof indicatorToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const drawn = () =>
      section.getByRole("button", { name: indicatorButton, exact: true }).evaluate((button) => {
        const mark = button.previousElementSibling;
        if (mark === null) return undefined;
        const own = mark.getBoundingClientRect();
        const box = button.getBoundingClientRect();
        return {
          text: mark.textContent,
          height: Math.round(own.height * 100) / 100,
          corner: getComputedStyle(mark).borderTopLeftRadius,
          onTheRight: own.x + own.width / 2 > box.x + box.width / 2,
          below: own.y + own.height / 2 > box.y + box.height / 2,
          border: getComputedStyle(mark).borderTopWidth,
          pulse: getComputedStyle(mark, "::before").content !== "none",
          position: getComputedStyle(mark).position,
        };
      });
    const first = {
      text: "3",
      height: 20,
      corner: "9999px",
      onTheRight: true,
      below: false,
      border: "0px",
      pulse: false,
      position: "absolute",
    };

    await caption(browser, component, "Before: the label is 3, on the top right corner.");
    expect(await drawn()).toEqual(first);

    await flip("Many");
    await caption(
      browser,
      component,
      "After: the label is 120 and maxValue is 99, so it shows 99+.",
    );
    expect(await drawn()).toEqual({ ...first, text: "99+" });

    await flip("Many");
    await flip("Bottom start");
    await caption(
      browser,
      component,
      "After: position is bottom-start, so it is on the bottom left.",
    );
    expect(await drawn()).toEqual({ ...first, onTheRight: false, below: true });

    await flip("Bottom start");
    await flip("Square");
    await caption(browser, component, "After: a size of 32 and a small radius make it a square.");
    expect(await drawn()).toEqual({ ...first, height: 32, corner: "4px" });

    await flip("Square");
    await flip("Zero");
    await caption(browser, component, "After: the label is 0 and showZero is off, so it is gone.");
    expect(await drawn()).toBeUndefined();

    await flip("Zero");
    await flip("Border");
    await caption(browser, component, "After: withBorder draws a line around it.");
    expect(await drawn()).toEqual({ ...first, border: "2px" });

    await flip("Border");
    await flip("Processing");
    await caption(browser, component, "After: processing sends rings out from it.");
    expect(await drawn()).toEqual({ ...first, pulse: true });

    await flip("Processing");
    await flip("Disabled");
    await caption(browser, component, "After: disabled leaves the button alone.");
    expect(await drawn()).toBeUndefined();

    await flip("Disabled");
    await flip("Unstyled");
    await caption(browser, component, "After: unstyled leaves the label in the flow of the page.");
    expect((await drawn())?.position).toBe("static");
  });
});
