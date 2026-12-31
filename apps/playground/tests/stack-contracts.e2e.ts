import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { stackSectionId } from "#/src/sections/stack-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/StackSection.tsx"));

const component = "Stack";

function layoutOf(page: Page, label: string) {
  return inSection(page, stackSectionId)
    .getByLabel(label, { exact: true })
    .evaluate((stack) => {
      const [first, second] = [...stack.children].map((child) => child.getBoundingClientRect());
      const box = stack.getBoundingClientRect();
      return {
        apart: Math.round(second.top - first.bottom),
        fromLeft: Math.round(first.left - box.left),
        fromRight: Math.round(box.right - first.right),
        fromTop: Math.round(first.top - box.top),
        fromBottom: Math.round(box.bottom - second.bottom),
      };
    });
}

describe("a Stack in the Stack section", () => {
  test("given its three variables through vars, lays its children out by them over its props", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, stackSectionId, component);
    const page = playwrightPage(hydrated);

    await caption(
      browser,
      component,
      'Before: the Stack given gap={8} and align="flex-start". Its buttons are 8px apart, at the top left.',
    );
    const byProps = await layoutOf(page, "Laid out by props");
    expect(byProps.apart).toBe(8);
    expect(byProps.fromLeft).toBe(0);
    expect(byProps.fromTop).toBe(0);

    await caption(
      browser,
      component,
      "After: the same props, with --stack-gap: 40px, --stack-align: flex-end and --stack-justify: flex-end given through vars. Its buttons are 40px apart, at the bottom right.",
    );
    const byVariables = await layoutOf(page, "Laid out by variables");
    expect(byVariables.apart).toBe(40);
    expect(byVariables.fromRight).toBe(0);
    expect(byVariables.fromBottom).toBe(0);
  });

  test("takes a string gap of 24 as 24 pixels", async ({ browser, hydrated }) => {
    await focusOn(browser, stackSectionId, component);
    const page = playwrightPage(hydrated);

    await caption(
      browser,
      component,
      "Before: the first outlined Stack, given gap={8}. Its buttons are 8px apart.",
    );
    expect((await layoutOf(page, "Laid out by props")).apart).toBe(8);

    await caption(
      browser,
      component,
      'After: the third outlined Stack, given gap="24", a string. Its buttons are 24px apart.',
    );
    expect((await layoutOf(page, 'Laid out by gap="24"')).apart).toBe(24);
  });

  test("as wide as its parent and given padding, ends where its parent ends and keeps its button inside the padding", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, stackSectionId, component);
    const page = playwrightPage(hydrated);

    await caption(
      browser,
      component,
      "Before: the first outlined Stack, 360px wide with no padding. Its buttons start at its edge.",
    );
    expect((await layoutOf(page, "Laid out by props")).fromLeft).toBe(0);

    await caption(
      browser,
      component,
      'After: the last outlined Stack, given w="100%" and p={20} in a box 360px wide. It is still 360px wide, and its button starts 20px in.',
    );
    const padded = await inSection(page, stackSectionId)
      .getByLabel("Padded to its parent", { exact: true })
      .evaluate((stack) => {
        const box = stack.getBoundingClientRect();
        const [button] = stack.children;
        return {
          width: Math.round(box.width * 100) / 100,
          pastParent: box.right - (stack.parentElement?.getBoundingClientRect().right ?? 0),
          inset: button.getBoundingClientRect().left - box.left,
        };
      });
    expect(padded).toEqual({ width: 360, pastParent: 0, inset: 20 });
  });
});
