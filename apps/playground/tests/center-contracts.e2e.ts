import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { centerSectionId } from "#/src/sections/center-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/CenterSection.tsx"));

const component = "Center";

function layoutOf(page: Page, text: string) {
  return inSection(page, centerSectionId)
    .getByText(text, { exact: true })
    .locator("..")
    .evaluate((root) => {
      const style = getComputedStyle(root);
      return {
        display: style.display,
        alignItems: style.alignItems,
        justifyContent: style.justifyContent,
        inline: root.getAttribute("data-inline"),
      };
    });
}

describe("a Center in the Center section", () => {
  test("centres its content as a flex box, an inline Center is an inline-flex box with data-inline, and Center.classes.root selects its root", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, centerSectionId, component);
    const page = playwrightPage(hydrated);

    await caption(
      browser,
      component,
      "Before: a Center with no inline. Its root is display flex, centred on both axes, with no data-inline.",
    );
    expect(await layoutOf(page, "Centered content")).toEqual({
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      inline: null,
    });

    await caption(
      browser,
      component,
      'After: the inline Center link. Its root is display inline-flex, still centred, with data-inline="true".',
    );
    expect(await layoutOf(page, "Inline centered link")).toEqual({
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      inline: "true",
    });

    await caption(
      browser,
      component,
      "Center.classes.root names the root's stable class, and the elements it selects are the two Centers.",
    );
    const stable = await inSection(page, centerSectionId).locator("code").textContent();
    expect(stable).toBe("osechi-Center-root");
    expect(await inSection(page, centerSectionId).locator(`.${stable}`).count()).toBe(2);
  });
});
