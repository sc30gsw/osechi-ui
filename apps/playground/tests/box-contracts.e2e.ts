import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { boxSectionId } from "#/src/sections/box-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

const component = "Box";

function variantOf(page: Page, text: string) {
  return inSection(page, boxSectionId)
    .getByText(text, { exact: true })
    .getAttribute("data-variant");
}

describe("a Box in the style props section", () => {
  test('writes data-variant="" for an empty variant and none for no variant', async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, boxSectionId, component);
    const page = playwrightPage(hydrated);

    await caption(
      browser,
      component,
      "Before: the Box given no variant. Its root has no data-variant attribute.",
    );
    expect(await variantOf(page, "No variant")).toBe(null);

    await caption(
      browser,
      component,
      'After: the Box given variant="". Its root has data-variant="", an empty value.',
    );
    expect(await variantOf(page, "Empty variant")).toBe("");
  });
});
