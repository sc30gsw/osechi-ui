import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { boxSectionId } from "#/src/sections/box-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

const component = "Box";
const height = 800;
const md = 992;

function variantOf(page: Page, text: string) {
  return inSection(page, boxSectionId)
    .getByText(text, { exact: true })
    .getAttribute("data-variant");
}

function shown(page: Page, text: string) {
  return inSection(page, boxSectionId).getByText(text, { exact: true }).isVisible();
}

describe("a Box in the style props section", () => {
  test('writes data-variant="" for an empty variant and none for no variant, and hiddenFrom and visibleFrom switch at md', async ({
    browser,
    hydrated,
  }) => {
    await browser.setViewport({ width: md - 1, height });
    await focusOn(browser, boxSectionId, component);
    const page = playwrightPage(hydrated);

    await caption(
      browser,
      component,
      'Step 1. Two Boxes: one given variant="", one given no variant. The first writes data-variant="", the second none.',
    );
    expect(await variantOf(page, "Empty variant")).toBe("");
    expect(await variantOf(page, "No variant")).toBe(null);

    await caption(
      browser,
      component,
      `Step 2. Before: ${md - 1}px wide, one pixel below md. "Hidden from md" shows, "Visible from md" is hidden.`,
    );
    expect(await shown(page, "Hidden from md")).toBe(true);
    expect(await shown(page, "Visible from md")).toBe(false);

    await browser.setViewport({ width: md, height });
    await caption(
      browser,
      component,
      `Step 3. After: ${md}px wide, at md. "Hidden from md" is hidden, "Visible from md" shows.`,
    );
    await expect.poll(() => shown(page, "Hidden from md")).toBe(false);
    expect(await shown(page, "Visible from md")).toBe(true);
  });
});
