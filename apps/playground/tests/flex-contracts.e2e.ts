import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { flexSectionId } from "#/src/sections/flex-setups.ts";
import { expectTheButtonToBalanceTheRows } from "#/tests/support/balanced-rows.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/FlexSection.tsx"));

const component = "Flex";

function gapsOf(page: Page, label: string) {
  return inSection(page, flexSectionId)
    .getByLabel(label, { exact: true })
    .evaluate((flex) => {
      const style = getComputedStyle(flex);
      return { row: style.rowGap, column: style.columnGap };
    });
}

describe("a Flex in the Flex section", () => {
  test('takes gap="1rem 2rem" as a row gap of 1rem and a column gap of 2rem', async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, flexSectionId, component);
    const page = playwrightPage(hydrated);

    await caption(
      browser,
      component,
      'Before: the Flex given gap="1rem". Its rows and its columns are both 16px apart.',
    );
    expect(await gapsOf(page, "Gap of one value")).toEqual({ row: "16px", column: "16px" });

    await caption(
      browser,
      component,
      'After: the Flex given gap="1rem 2rem". Its rows stay 16px apart and its columns move to 32px.',
    );
    expect(await gapsOf(page, "Gap of two values")).toEqual({ row: "16px", column: "32px" });
  });

  test('evens out its rows with wrap="balance" where the browser can, and wraps as before elsewhere', async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, flexSectionId, component);
    await expectTheButtonToBalanceTheRows(browser, playwrightPage(hydrated), {
      component,
      sectionId: flexSectionId,
    });
  });
});
