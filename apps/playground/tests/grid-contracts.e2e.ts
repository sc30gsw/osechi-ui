import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { gridSectionId } from "#/src/sections/grid-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

const component = "Grid";

function cell(page: Page, text: string) {
  return inSection(page, gridSectionId).getByText(text, { exact: true });
}

async function boxOf(page: Page, text: string) {
  const box = await cell(page, text).boundingBox();
  if (box === null) throw new Error(`no box for ${text}.`);
  return box;
}

async function wraps(page: Page, first: string, last: string) {
  const from = await boxOf(page, first);
  const to = await boxOf(page, last);
  return to.y >= from.y + from.height;
}

function outlineOf(page: Page, text: string) {
  return cell(page, text).evaluate((element) => getComputedStyle(element).outlineStyle);
}

describe("a Grid in the grid section", () => {
  test("keeps 24 columns of span 1 in the one row that columns={24} gives, at a fractional width", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, gridSectionId, component);
    const page = playwrightPage(hydrated);
    await cell(page, "Over 1").scrollIntoViewIfNeeded();

    await caption(
      browser,
      component,
      "Before: a Grid with columns={24} and 25 columns of span 1. The last one has no room and wraps to a second row.",
    );
    expect(await wraps(page, "Over 1", "Over 25")).toBe(true);

    await caption(
      browser,
      component,
      "After: the same Grid with 24 columns of span 1. They fill one row, and none wraps.",
    );
    expect(await wraps(page, "Full 1", "Full 24")).toBe(false);
  });

  test('lets the page style a column through @container osechi-grid only when type="container"', async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, gridSectionId, component);
    const page = playwrightPage(hydrated);
    await cell(page, "Column of a grid with no type").scrollIntoViewIfNeeded();

    await caption(
      browser,
      component,
      "Before: a Grid with no type. The page's @container osechi-grid rule does not reach its column, which has no outline.",
    );
    expect(await outlineOf(page, "Column of a grid with no type")).toBe("none");

    await caption(
      browser,
      component,
      'After: a Grid with type="container". Its container part is named osechi-grid, so the same rule draws a dashed outline round its column.',
    );
    expect(await outlineOf(page, "Column of a container grid")).toBe("dashed");
  });
});
