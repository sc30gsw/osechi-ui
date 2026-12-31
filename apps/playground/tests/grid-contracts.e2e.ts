import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { gridSectionId, wideRowsName } from "#/src/sections/grid-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/GridSection.tsx"));

const component = "Grid";
const narrowScreen = { width: 800, height: 600 };
const rowWidthAtMost = 2200;

function cell(page: Page, text: string) {
  return inSection(page, gridSectionId).getByText(text, { exact: true });
}

async function widthOf(page: Page, text: string): Promise<number> {
  return (await sizeOf(cell(page, text))).width;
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

function endOfGrid(page: Page, text: string) {
  return cell(page, text).evaluate((column) => {
    const grid = column.parentElement?.parentElement;
    const holder = grid?.parentElement;
    if (!grid || !holder) throw new Error("the column is in no Grid.");
    return grid.getBoundingClientRect().right - holder.getBoundingClientRect().right;
  });
}

describe("a Grid in the grid section", () => {
  test("given unstyled, drops the look of its columns too, so each is a block of its own row", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, gridSectionId, component);
    const page = playwrightPage(hydrated);
    await cell(page, "Other unstyled block").scrollIntoViewIfNeeded();

    await caption(
      browser,
      component,
      "Before: the first outlined Grid, 360px wide, with two columns of span 6. They share one row.",
    );
    expect(await wraps(page, "Styled half", "Other styled half")).toBe(false);
    expect(await widthOf(page, "Styled half")).toBe(180);

    await caption(
      browser,
      component,
      "After: the second outlined Grid, the same with unstyled. Its columns lose their look too, and each takes a whole row.",
    );
    expect(await wraps(page, "Unstyled block", "Other unstyled block")).toBe(true);
    expect(await widthOf(page, "Unstyled block")).toBe(360);
  });

  test("takes a string gap of 8 as 8 pixels and keeps its columns in one row", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, gridSectionId, component);
    const page = playwrightPage(hydrated);
    await cell(page, "Other spaced half").scrollIntoViewIfNeeded();

    await caption(
      browser,
      component,
      "Before: the first outlined Grid, given gap={0}. Its two columns of span 6 are 180px wide and touch.",
    );
    expect(await widthOf(page, "Styled half")).toBe(180);

    await caption(
      browser,
      component,
      'After: the third outlined Grid, given gap="8", a string. Its columns are 176px wide, 8px apart, in one row.',
    );
    const left = await boxOf(page, "Spaced half");
    const right = await boxOf(page, "Other spaced half");
    expect(await widthOf(page, "Spaced half")).toBe(176);
    expect(await widthOf(page, "Other spaced half")).toBe(176);
    expect(right.x - left.x - left.width).toBeCloseTo(8, 2);
    expect(right.y).toBe(left.y);
  });

  test("as wide as its parent and given padding, ends where its parent ends and keeps its padded columns in one row", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, gridSectionId, component);
    const page = playwrightPage(hydrated);
    await cell(page, "Padded half").scrollIntoViewIfNeeded();

    await caption(
      browser,
      component,
      "Before: the first outlined Grid, with no padding. Its two columns of span 6 are 180px wide.",
    );
    expect(await widthOf(page, "Styled half")).toBe(180);

    await caption(
      browser,
      component,
      'After: the last outlined Grid, given w="100%" and p={20}, with p={20} on each column. It still ends where its parent ends, and its columns share one row.',
    );
    expect(await endOfGrid(page, "Padded half")).toBe(0);
    expect(await wraps(page, "Padded half", "Other padded half")).toBe(false);
    expect(await widthOf(page, "Padded half")).toBe(160);
  });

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

  test("lets a visitor on a narrow screen scroll the wide rows to their last column, with the wheel or the keyboard", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, gridSectionId, component);
    const page = playwrightPage(hydrated);
    await page.setViewportSize(narrowScreen);
    await cell(page, "Full 1").hover();
    const lastColumnEnd = async () => {
      const { x, width } = await boxOf(page, "Full 24");
      return x + width;
    };

    await caption(
      browser,
      component,
      "Before: on a narrow screen the row of 24 columns runs past the right edge, and its last column is out of sight.",
    );
    expect(await lastColumnEnd()).toBeGreaterThan(narrowScreen.width);

    await page.mouse.wheel(rowWidthAtMost, 0);
    await expect.poll(lastColumnEnd).toBeLessThanOrEqual(narrowScreen.width);
    expect((await boxOf(page, "Full 24")).x).toBeGreaterThan(0);
    await caption(
      browser,
      component,
      "After: the wheel scrolls the rows sideways, and the 24th column is in the one row with the others.",
    );

    await inSection(page, gridSectionId)
      .getByRole("group", { name: wideRowsName, exact: true })
      .press("ArrowLeft");
    await expect.poll(lastColumnEnd).toBeGreaterThan(narrowScreen.width);
    await caption(browser, component, "The left arrow key scrolls the rows back.");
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
