import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  semiCircleProgressSectionId,
  type SemiCircleProgressToggle,
} from "#/src/sections/semi-circle-progress-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/SemiCircleProgressSection.tsx"));

const component = "SemiCircleProgress";

function drawnIn(root: HTMLElement | SVGElement) {
  const partOf = (part: string) => {
    const found = root.querySelector(`.osechi-SemiCircleProgress-${part}`);
    if (found === null) throw new Error(`the section draws no ${part}`);
    return found;
  };
  const filled = partOf("filledSegment");
  const style = getComputedStyle(filled);
  const box = root.getBoundingClientRect();
  const label = partOf("label").getBoundingClientRect();
  return {
    share: Number.parseFloat(style.strokeDashoffset) / 100,
    opacity: style.strokeOpacity,
    stroke: style.stroke,
    empty: getComputedStyle(partOf("emptySegment")).stroke,
    transform: getComputedStyle(partOf("svg")).transform,
    thickness: filled.getAttribute("stroke-width"),
    width: Math.round(box.width * 100) / 100,
    labelFromTop: Math.round(label.top - box.top),
    labelFromBottom: Math.round(box.bottom - label.bottom),
    labelOffCentre: Math.abs(label.top + label.height / 2 - box.top - box.height / 2) < 1,
  };
}

type Drawn = ReturnType<typeof drawnIn>;

const changes = [
  ["Fill 80%", "The filled part grows from 40% to 80%.", { share: 0.4 }, { share: 0.8 }],
  [
    "Empty at 0",
    "Nothing is filled at 0, with no sliver left at the start.",
    { share: 0.4, opacity: "1" },
    { share: 0, opacity: "0" },
  ],
  [
    "Hang down",
    "The half circle hangs down, and its label moves to the flat edge at the top.",
    { labelFromBottom: 0 },
    { labelFromTop: 0 },
  ],
  [
    "Fill from the right",
    "The filled part starts from the right.",
    { transform: "matrix3d(-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1)" },
    { transform: "none" },
  ],
  [
    "Label in the middle",
    "The label moves to the middle of the drawing's height.",
    { labelFromBottom: 0, labelOffCentre: false },
    { labelOffCentre: true },
  ],
  [
    "Thick stroke",
    "The band grows from 12 to 28 pixels.",
    { thickness: "12" },
    { thickness: "28" },
  ],
  ["Larger", "The drawing grows from 200 to 280 pixels.", { width: 200 }, { width: 280 }],
  [
    "Own colours",
    "The filled part turns red and the rest turns sand.",
    {},
    { stroke: "rgb(192, 38, 38)", empty: "rgb(250, 214, 165)" },
  ],
] as const satisfies readonly (readonly [
  SemiCircleProgressToggle,
  string,
  Partial<Drawn>,
  Partial<Drawn>,
])[];

describe("SemiCircleProgress in a freshly hydrated page", () => {
  test("the buttons after it hydrate, and each one changes the drawing, checked with its prop off and then on", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, semiCircleProgressSectionId, component);
    const section = inSection(playwrightPage(hydrated), semiCircleProgressSectionId);
    const progress = section.getByRole("progressbar", { name: "Storage used", exact: true });
    const drawn = () => progress.evaluate(drawnIn);
    const flip = (name: SemiCircleProgressToggle) =>
      section.getByRole("button", { name, exact: true }).click();

    for (const [name, check, before, after] of changes) {
      await caption(browser, component, `${name}: before (off). ${check}`);
      await expect.poll(drawn).toMatchObject(before);
      await flip(name);
      await caption(browser, component, `${name}: after (on). ${check}`);
      await expect.poll(drawn).toMatchObject(after);
      await flip(name);
    }

    await flip("Move for 800 ms");
    await caption(browser, component, "Move for 800 ms: before (on, at 40%).");
    await progress.evaluate((root) => {
      root.addEventListener("transitionend", (event) => {
        const { propertyName, elapsedTime } = event as TransitionEvent;
        if (propertyName !== "stroke-dashoffset") return;
        root.dataset["moved"] = `${elapsedTime.toFixed(1)}s`;
      });
    });
    await expect
      .poll(() => progress.evaluate((root) => root.getAnimations({ subtree: true }).length))
      .toBe(0);
    await flip("Fill 80%");
    await caption(
      browser,
      component,
      "Move for 800 ms: after. The filled part moved to 80% over 800 ms.",
    );
    await expect.poll(() => progress.getAttribute("data-moved")).toBe("0.8s");
    expect((await drawn()).share).toBe(0.8);
    expect(await progress.getAttribute("aria-valuenow")).toBe("80");
    expect(await progress.getAttribute("aria-valuetext")).toBe("80%");

    await caption(browser, component, "Decoration only: before (off). It is read as 80 percent.");
    await flip("Decoration only");
    await caption(browser, component, "Decoration only: after (on). Only its text is read.");
    await expect.poll(() => progress.count()).toBe(0);
  });
});
