import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { spaceSectionId } from "#/src/sections/space-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

const component = "Space";

function spaceUnder(page: Page, label: string) {
  return inSection(page, spaceSectionId)
    .getByText(label, { exact: true })
    .locator("xpath=following-sibling::*[1]/*[1]");
}

function heightOf(page: Page, label: string): Promise<number> {
  return spaceUnder(page, label).evaluate((node) => node.getBoundingClientRect().height);
}

describe("a Space in a column too short for it", () => {
  test("keeps the height h gives it as its minimum, with unstyled too", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, spaceSectionId, component);
    const page = playwrightPage(hydrated);
    await inSection(page, spaceSectionId)
      .getByText("A short column holding a space", { exact: true })
      .evaluate((node) => node.scrollIntoView({ block: "center" }));
    const column = await spaceUnder(page, "A short column holding a space").evaluate(
      (node) => node.parentElement?.getBoundingClientRect().height ?? 0,
    );

    await caption(
      browser,
      component,
      'Before: a Space with h="xl" in a 4px tall flex column. The blue block keeps its full height and overflows the dashed column.',
    );
    const styled = await heightOf(page, "A short column holding a space");
    expect(styled).toBeGreaterThan(column);

    await caption(
      browser,
      component,
      "After: the same Space given unstyled. The blue block still keeps its full height, as tall as the one above.",
    );
    expect(await heightOf(page, "A short column holding an unstyled space")).toBe(styled);
  });
});
