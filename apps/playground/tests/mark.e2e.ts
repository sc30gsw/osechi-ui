import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/MarkSection.tsx"));

const component = "Mark";

const text = { black: "color(srgb-linear 0 0 0)", white: "color(srgb-linear 1 1 1)" };

describe("a Mark in a light and a dark scheme", () => {
  test("changes its colour in both schemes, and its text turns white on a dark colour", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "mark", component);
    const section = inSection(playwrightPage(hydrated), "mark");
    const lookOf = (scheme: "light" | "dark") =>
      section.getByText(`${scheme} mark`, { exact: true }).evaluate((node) => {
        const { backgroundColor, color } = getComputedStyle(node);
        return { background: backgroundColor, text: color };
      });
    const choose = (color: string) =>
      section.getByRole("button", { name: color, exact: true }).click();

    await caption(
      browser,
      component,
      "Before: yellow, the default. The light scheme takes a soft shade with black text, the dark one a thin layer with white text.",
    );
    const yellow = { light: await lookOf("light"), dark: await lookOf("dark") };
    expect(yellow.light.background).not.toBe(yellow.dark.background);
    expect([yellow.light.text, yellow.dark.text]).toEqual([text.black, text.white]);

    await choose("teal");
    await caption(browser, component, "After: teal. Each scheme takes its own shade of teal.");
    const teal = { light: await lookOf("light"), dark: await lookOf("dark") };
    expect(teal.light.background).not.toBe(yellow.light.background);
    expect(teal.dark.background).not.toBe(yellow.dark.background);
    expect(teal.light.background).not.toBe(teal.dark.background);

    await choose("#000080");
    await caption(
      browser,
      component,
      "After: the CSS colour #000080. Both schemes show the same navy, and the text turns white.",
    );
    for (const scheme of ["light", "dark"] as const) {
      expect(await lookOf(scheme)).toEqual({ background: "rgb(0, 0, 128)", text: text.white });
    }

    await choose("yellow");
    await caption(browser, component, "Yellow again: the first look is back.");
    expect(await lookOf("light")).toEqual(yellow.light);
    expect(await lookOf("dark")).toEqual(yellow.dark);
  });
});
