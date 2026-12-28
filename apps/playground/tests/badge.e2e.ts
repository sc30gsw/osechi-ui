import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/BadgeSection.tsx"));

describe("Badge in a freshly hydrated page", () => {
  test("each setting changes the badge that shows a review state, and turning it off brings the badge back", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "badge", "Badge");
    const section = inSection(playwrightPage(hydrated), "badge");
    const badge = section.getByTestId("badge-live");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const read = (property: string, pseudo?: string) =>
      badge.evaluate(
        (element, [name, of]) => getComputedStyle(element, of).getPropertyValue(name),
        [property, pseudo] as const,
      );
    const width = () => badge.evaluate((element) => (element as HTMLElement).offsetWidth);
    const height = () => badge.evaluate((element) => (element as HTMLElement).offsetHeight);

    await caption(browser, "Badge", "Large: before (off). The badge is 24 pixels high.");
    expect(await height()).toBe(24);
    await toggle("Large");
    await caption(browser, "Badge", "Large: after (on). It is 32 pixels high, with a larger text.");
    expect(await height()).toBe(32);

    const blue = await read("background-color");
    await caption(
      browser,
      "Badge",
      "Yellow colour: before (off). The badge is the primary blue with white text.",
    );
    await toggle("Yellow colour");
    await caption(
      browser,
      "Badge",
      "Yellow colour: after (on). It is yellow, and its text turns dark to stay readable.",
    );
    expect(await read("background-color")).not.toBe(blue);
    const darkText = await read("color");
    await toggle("White text");
    await caption(
      browser,
      "Badge",
      "White text: after (on). autoContrast is off, so the text is white on yellow.",
    );
    expect(await read("color")).not.toBe(darkText);
    await toggle("White text");
    expect(await read("color")).toBe(darkText);
    await toggle("Yellow colour");
    expect(await read("background-color")).toBe(blue);

    await caption(browser, "Badge", "Light: before (off). The badge is solid.");
    await toggle("Light");
    await caption(browser, "Badge", "Light: after (on). It is a soft tint with coloured text.");
    expect(await badge.getAttribute("data-variant")).toBe("light");
    expect(await read("background-color")).not.toBe(blue);
    await toggle("Light");

    await caption(browser, "Badge", "Dot: before (off). There is no dot.");
    expect(await read("content", "::before")).toBe("none");
    await toggle("Dot");
    await caption(browser, "Badge", "Dot: after (on). A blue dot stands before plain text.");
    expect(await read("background-color", "::before")).toBe(blue);
    await toggle("Dot");

    await caption(browser, "Badge", "Gradient: before (off). The badge has one colour.");
    expect(await read("background-image")).toBe("none");
    await toggle("Gradient");
    await caption(browser, "Badge", "Gradient: after (on). It runs from grape to violet.");
    expect(await read("background-image")).toMatch(/^linear-gradient\(90deg/);
    await toggle("Gradient");

    await caption(browser, "Badge", "Small radius: before (off). The ends are round.");
    expect(await read("border-top-left-radius")).toBe("9999px");
    await toggle("Small radius");
    await caption(browser, "Badge", "Small radius: after (on). The corners are 4 pixels.");
    expect(await read("border-top-left-radius")).toBe("4px");
    await toggle("Small radius");

    await caption(
      browser,
      "Badge",
      "Left and Right section: before (off). The badge holds its label alone.",
    );
    expect(await badge.textContent()).toBe("In review");
    await toggle("Left section");
    await toggle("Right section");
    await caption(
      browser,
      "Badge",
      "Left and Right section: after (on). A star leads the label and a 3 follows it.",
    );
    expect(await badge.textContent()).toBe("★In review3");

    await caption(
      browser,
      "Badge",
      "Full width: before (off). The badge is as wide as its content.",
    );
    expect(await width()).toBeLessThan(200);
    await toggle("Full width");
    await caption(browser, "Badge", "Full width: after (on). It fills its 320 pixel wide block.");
    expect(await width()).toBe(320);
    for (const name of ["Full width", "Left section", "Right section"]) await toggle(name);

    await caption(browser, "Badge", "Circle: before (off). The badge is wider than it is high.");
    expect(await width()).toBeGreaterThan(32);
    await toggle("Circle");
    await caption(browser, "Badge", "Circle: after (on). It is a 32 pixel circle around a 7.");
    expect(await width()).toBe(32);
    expect(await badge.textContent()).toBe("7");
  });
});
