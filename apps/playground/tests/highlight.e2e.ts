import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Highlight";
const test = base.extend(showsOnly("../src/sections/HighlightSection.tsx"));

describe("a Highlight in a list that is searched", () => {
  test("marks what the user types, and each setting changes what it finds or how it looks", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "highlight", component);
    const section = inSection(playwrightPage(hydrated), "highlight");
    const search = section.getByLabel("Find a dish", { exact: true });
    const marks = section.locator("[data-dish] mark");
    const flip = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const lookOf = (property: string) =>
      marks
        .first()
        .evaluate((mark, name) => getComputedStyle(mark).getPropertyValue(name), property);

    await caption(
      browser,
      component,
      'Before: the field holds "sweet". Each match is marked, the one in "sweeter" included.',
    );
    expect(await marks.allTextContents()).toEqual(["sweet", "sweet", "sweet"]);

    await flip("Whole words only");
    await caption(browser, component, 'After: whole words only. "sweeter" has no mark now.');
    expect(await marks.allTextContents()).toEqual(["sweet", "sweet"]);
    await flip("Whole words only");

    await search.fill("cafe");
    await caption(
      browser,
      component,
      'After typing "cafe": "Café" is marked, in another case and with an accent.',
    );
    expect(await marks.allTextContents()).toEqual(["Café"]);
    await flip("The same accents only");
    await caption(browser, component, 'After: the same accents only. "cafe" finds nothing.');
    expect(await marks.count()).toBe(0);
    await flip("The same accents only");
    await flip("The same case only");
    expect(await marks.count()).toBe(0);
    await flip("The same case only");
    expect(await marks.allTextContents()).toEqual(["Café"]);

    await search.fill("ma");
    const yellow = await lookOf("background-color");
    await flip("Teal marks");
    await flip("Bold marks");
    await caption(browser, component, 'After typing "ma": the marks are teal and bold.');
    expect(await lookOf("background-color")).not.toBe(yellow);
    expect(await lookOf("font-weight")).toBe("700");
    await flip("Teal marks");
    await flip("Bold marks");
    expect(await lookOf("background-color")).toBe(yellow);

    await flip("Gradient text");
    await caption(browser, component, "After: gradient text. The marked letters stay readable.");
    expect(await lookOf("-webkit-text-fill-color")).toBe(await lookOf("color"));
    await flip("Gradient text");

    await search.fill("");
    await caption(browser, component, "After the field is empty: nothing is marked.");
    expect(await marks.count()).toBe(0);
    expect(await section.locator("[data-dish]").first().textContent()).toBe(
      "Kuromame, sweet black beans",
    );
  });
});
