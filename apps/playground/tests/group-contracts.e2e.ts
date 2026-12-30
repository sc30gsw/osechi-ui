import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { groupSectionId } from "#/src/sections/group-setups.ts";
import { expectTheButtonToBalanceTheRows } from "#/tests/support/balanced-rows.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { sizesOfRows } from "#/tests/support/rows.ts";

const test = base.extend(showsOnly("../src/sections/GroupSection.tsx"));

const component = "Group";

async function childrenOf(page: Page, label: string) {
  const { lefts, ...measured } = await inSection(page, groupSectionId)
    .getByLabel(label, { exact: true })
    .evaluate((group) => {
      const around = group.getBoundingClientRect();
      const boxes = [...group.children].map((child) => child.getBoundingClientRect());
      return {
        widths: boxes.map(({ width }) => Math.round(width)),
        lefts: boxes.map(({ left }) => left),
        after: Math.round(around.right - (boxes.at(-1)?.right ?? around.right)),
        before: Math.round((boxes[0]?.left ?? around.left) - around.left),
      };
    });
  return { ...measured, rows: sizesOfRows(lefts).length };
}

describe("a Group in the Group section", () => {
  test("grows padded children to equal shares of one row", async ({ browser, hydrated }) => {
    await focusOn(browser, groupSectionId, component);
    const page = playwrightPage(hydrated);

    const natural = await childrenOf(page, "Padded children");
    await caption(
      browser,
      component,
      `Before: grow off. The two padded children are as wide as their content, ${natural.widths.join(" and ")} px, so a Group of 360 px draws them on ${natural.rows} rows.`,
    );
    expect(natural.widths.reduce((sum, width) => sum + width, 0)).toBeGreaterThan(360);
    expect(natural.rows).toBe(2);

    const grown = await childrenOf(page, "Padded children that grow");
    await caption(
      browser,
      component,
      `After: grow on. The two padded children take ${grown.widths.join(" and ")} px, half the row each with the padding counted in, and share one row.`,
    );
    expect(grown).toMatchObject({ widths: [180, 180], rows: 1 });
  });

  test("takes a string gap of 8 as 8 pixels and keeps the shares of children that grow", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, groupSectionId, component);
    const page = playwrightPage(hydrated);

    await caption(
      browser,
      component,
      "Before: grow and gap={0}. The two children take 180 px each and touch.",
    );
    expect(await childrenOf(page, "Padded children that grow")).toMatchObject({
      widths: [180, 180],
      rows: 1,
    });

    await caption(
      browser,
      component,
      'After: the same Group with gap="8", a string. The two children take 176 px each, 8 px apart, and still share one row.',
    );
    expect(await childrenOf(page, 'Children that grow with gap="8"')).toMatchObject({
      widths: [176, 176],
      rows: 1,
      after: 0,
    });
  });

  test("follows --group-justify given through vars", async ({ browser, hydrated }) => {
    await focusOn(browser, groupSectionId, component);
    const page = playwrightPage(hydrated);

    const fromTheProp = await childrenOf(page, "Justify from the prop");
    await caption(
      browser,
      component,
      'Before: justify="center" and no variable given. The button sits in the middle of the row.',
    );
    expect(Math.abs(fromTheProp.before - fromTheProp.after)).toBeLessThanOrEqual(1);

    const fromTheVariable = await childrenOf(page, "Justify from the variable");
    await caption(
      browser,
      component,
      "After: the same Group with --group-justify: flex-end given through vars. The button moves to the end of the row.",
    );
    expect(fromTheVariable.after).toBe(0);
    expect(fromTheVariable.before).toBeGreaterThan(0);
  });

  test('evens out its rows with wrap="balance" where the browser can, and wraps as before elsewhere', async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, groupSectionId, component);
    await expectTheButtonToBalanceTheRows(browser, playwrightPage(hydrated), {
      component,
      sectionId: groupSectionId,
    });
  });
});
