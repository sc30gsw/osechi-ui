import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  themeIconName,
  themeIconSectionId,
  type themeIconToggles,
} from "#/src/sections/theme-icon-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ThemeIconSection.tsx"));

const component = "ThemeIcon";

describe("an icon on a coloured ground", () => {
  test("changes its variant, its colour, its size and its corners, and loses its ground when it is unstyled", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, themeIconSectionId, component);
    const section = inSection(playwrightPage(hydrated), themeIconSectionId);
    const flip = (name: (typeof themeIconToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const drawn = () =>
      section.getByRole("img", { name: themeIconName }).evaluate((node) => {
        const { width, height } = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        return {
          width: Math.round(width),
          height: Math.round(height),
          ground: style.backgroundColor,
          corner: Math.round(Number.parseFloat(style.borderTopLeftRadius)),
        };
      });

    await caption(browser, component, "前：主の色で塗った 28px のアイコン。");
    const first = await drawn();
    expect(first).toMatchObject({ width: 28, height: 28, corner: 8 });

    await flip("Light");
    await caption(browser, component, "後：variant が light なので、地が淡くなる。");
    const light = await drawn();
    expect(light.ground).not.toBe(first.ground);

    await flip("Teal");
    await caption(browser, component, "後：color が teal になる。");
    expect((await drawn()).ground).not.toBe(light.ground);

    await flip("Large");
    await caption(browser, component, "後：size が xl の 44px になり、角の丸みも大きくなる。");
    expect(await drawn()).toMatchObject({ width: 44, height: 44, corner: 13 });

    await flip("Round");
    await caption(browser, component, "後：radius が 22 なので、円になる。");
    expect(await drawn()).toMatchObject({ width: 44, corner: 22 });

    await flip("Unstyled");
    await caption(browser, component, "後：unstyled で、地が消える。");
    expect((await drawn()).ground).toBe("rgba(0, 0, 0, 0)");
  });
});
