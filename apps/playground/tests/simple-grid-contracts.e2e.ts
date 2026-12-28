import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { simpleGridSectionId } from "#/src/sections/simple-grid-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/SimpleGridSection.tsx"));

const component = "SimpleGrid";

function outlineOf(page: Page, text: string) {
  return inSection(page, simpleGridSectionId)
    .getByText(text, { exact: true })
    .evaluate((cell) => getComputedStyle(cell).outlineStyle);
}

describe("a SimpleGrid in the simple grid section", () => {
  test('lets the page style a cell through @container simple-grid only when type="container"', async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, simpleGridSectionId, component);
    const page = playwrightPage(hydrated);

    await caption(
      browser,
      component,
      "Before: a SimpleGrid with no type. The page's @container simple-grid rule does not reach its cell, which has no outline.",
    );
    expect(await outlineOf(page, "Cell of a grid with no type")).toBe("none");

    await caption(
      browser,
      component,
      'After: a SimpleGrid with type="container". Its container part is named simple-grid, so the same rule draws a dashed outline round its cell.',
    );
    expect(await outlineOf(page, "Cell of a container grid")).toBe("dashed");
  });
});
