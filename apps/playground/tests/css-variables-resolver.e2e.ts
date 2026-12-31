import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import {
  cssVariablesGap,
  cssVariablesId,
  cssVariablesNames,
  cssVariablesOpenBracket,
  cssVariablesSection,
  cssVariablesTones,
} from "#/src/sections/css-variables-setups.ts";

const test = base.extend(showsOnly("../src/sections/CssVariablesSection.tsx"));

const component = "OsechiProvider cssVariablesResolver";

function sectionOf(page: Page) {
  return page.getByRole("region", { name: cssVariablesSection });
}

function lookOf(page: Page, label: string) {
  return sectionOf(page)
    .getByLabel(label)
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return { background: style.backgroundColor, padding: style.paddingLeft };
    });
}

describe("cssVariablesResolver of OsechiProvider in a freshly hydrated page", () => {
  test(
    "a resolver gives a box the colour of its scheme and a gap, the scheme switch changes the colour, a dark island keeps its own, and withdrawing the resolver takes them away",
    { tags: ["rule:css-variables-resolver"] },
    async ({ browser, hydrated }) => {
      await focusOn(browser, cssVariablesId, component);
      const page = playwrightPage(hydrated);
      const section = sectionOf(page);
      const scheme = section.getByLabel(cssVariablesNames.scheme);
      await expect.poll(() => scheme.textContent()).toBe("light");

      await caption(
        browser,
        component,
        "Step 1. Before: the provider has no resolver, so both boxes show the fallback grey and no gap.",
      );
      expect(await lookOf(page, cssVariablesNames.own)).toEqual({
        background: cssVariablesTones.fallback,
        padding: "0px",
      });
      expect(await lookOf(page, cssVariablesNames.island)).toEqual({
        background: cssVariablesTones.fallback,
        padding: "0px",
      });

      await section.getByRole("button", { name: cssVariablesNames.give }).click();
      await expect
        .poll(async () => (await lookOf(page, cssVariablesNames.own)).background)
        .toBe(cssVariablesTones.light);
      await caption(
        browser,
        component,
        `Step 2. After giving the resolver: the box in the light scheme shows the light colour, both boxes have a gap of ${cssVariablesGap}, and the box in the dark island shows the dark colour.`,
      );
      expect(await lookOf(page, cssVariablesNames.own)).toEqual({
        background: cssVariablesTones.light,
        padding: cssVariablesGap,
      });
      expect(await lookOf(page, cssVariablesNames.island)).toEqual({
        background: cssVariablesTones.dark,
        padding: cssVariablesGap,
      });

      await caption(
        browser,
        component,
        "Step 3. Before: the section is in the light scheme, with the light colour.",
      );
      await section.getByRole("button", { name: cssVariablesNames.switch }).click();
      await expect.poll(() => scheme.textContent()).toBe("dark");
      await expect
        .poll(async () => (await lookOf(page, cssVariablesNames.own)).background)
        .toBe(cssVariablesTones.dark);
      await caption(
        browser,
        component,
        "Step 4. After switching the scheme: the first box shows the dark colour, and the island's box shows the dark colour it had.",
      );
      expect((await lookOf(page, cssVariablesNames.island)).background).toBe(
        cssVariablesTones.dark,
      );

      await section.getByRole("button", { name: cssVariablesNames.switch }).click();
      await expect.poll(() => scheme.textContent()).toBe("light");
      await section.getByRole("button", { name: cssVariablesNames.withdraw }).click();
      await expect
        .poll(async () => (await lookOf(page, cssVariablesNames.own)).background)
        .toBe(cssVariablesTones.fallback);
      await caption(
        browser,
        component,
        "Step 5. After withdrawing the resolver: both boxes are back to the fallback grey with no gap.",
      );
      expect(await lookOf(page, cssVariablesNames.island)).toEqual({
        background: cssVariablesTones.fallback,
        padding: "0px",
      });
    },
  );

  test(
    "a value whose number runs into an open bracket is left out, and every value after it in the provider's style stays",
    { tags: ["rule:css-variables-resolver"] },
    async ({ browser, hydrated }) => {
      await focusOn(browser, cssVariablesId, component);
      const page = playwrightPage(hydrated);
      const section = sectionOf(page);
      const look = async () => ({
        own: await lookOf(page, cssVariablesNames.own),
        island: await lookOf(page, cssVariablesNames.island),
      });
      const painted = {
        own: { background: cssVariablesTones.light, padding: cssVariablesGap },
        island: { background: cssVariablesTones.dark, padding: cssVariablesGap },
      };

      await section.getByRole("button", { name: cssVariablesNames.give }).click();
      await expect.poll(look).toEqual(painted);
      await caption(
        browser,
        component,
        `Step 1. Before: the resolver gives colours and a gap of ${cssVariablesGap}, and both boxes show them.`,
      );

      await section.getByRole("button", { name: cssVariablesNames.break }).click();
      await expect
        .poll(() => section.getByRole("button", { name: cssVariablesNames.mend }).count())
        .toBe(1);
      await caption(
        browser,
        component,
        `Step 2. After adding the value ${cssVariablesOpenBracket} before them: that value is left out, and both boxes keep their colours and gap.`,
      );
      expect(await look()).toEqual(painted);

      await section.getByRole("button", { name: cssVariablesNames.mend }).click();
      await expect
        .poll(() => section.getByRole("button", { name: cssVariablesNames.break }).count())
        .toBe(1);
      await caption(
        browser,
        component,
        "Step 3. After taking the value away: both boxes are as they were.",
      );
      expect(await look()).toEqual(painted);
    },
  );
});
