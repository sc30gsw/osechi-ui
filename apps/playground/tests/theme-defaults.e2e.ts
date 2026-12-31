import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { themeDefaultsNames, themeDefaultsValues } from "#/src/sections/theme-defaults-setups.ts";
import { located, test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { evaluateThroughTheNumbers, type Target } from "#/tests/support/targets.ts";

const test = base.extend(showsOnly("../src/sections/ThemeDefaultsSection.tsx"));

const fromTheme: Target = { role: "button", name: themeDefaultsNames.fromTheme };
const ownProps: Target = { role: "button", name: themeDefaultsNames.ownProps };
const link: Target = { role: "link", name: themeDefaultsNames.link };
const switchVariant: Target = { role: "button", name: themeDefaultsNames.switchVariant };
const keptInput: Target = { role: "textbox", name: themeDefaultsNames.keptInput };
const typed = "typed before the theme changed";

function tagOf([element]: Element[]): string {
  return element.tagName;
}

function focusedLabel(): string | null {
  return document.activeElement?.getAttribute("aria-label") ?? null;
}

describe("the Theme defaults section in a freshly hydrated page", () => {
  test("typing in the field and pressing the switch moves the Buttons that take the theme's variant to its new default, keeps the field's text and focus, the variant a Button gives itself, and the withProps link an <a> with its href and the declared height of its own size", async ({
    browser,
    expectedLiteral,
    screen,
    styleOf,
  }) => {
    const variantOf = (target: Target) => located(screen, target).getAttribute("data-variant");
    const field = located(screen, keptInput);
    const linkElement = located(screen, link);

    expect(await variantOf(fromTheme)).toBe(themeDefaultsValues.variant);
    expect(await variantOf(link)).toBe(themeDefaultsValues.variant);
    expect(await variantOf(ownProps)).toBe(themeDefaultsValues.ownVariant);

    await field.click();
    await field.fill(typed);
    await located(screen, switchVariant).click();

    await expect.poll(() => variantOf(fromTheme)).toBe(themeDefaultsValues.switchedVariant);
    expect(await variantOf(link)).toBe(themeDefaultsValues.switchedVariant);
    expect(await variantOf(ownProps)).toBe(themeDefaultsValues.ownVariant);
    await expect(field).toHaveValue(typed);
    expect(await browser.evaluate(focusedLabel)).toBe(themeDefaultsNames.keptInput);
    expect(await evaluateThroughTheNumbers(browser, [linkElement], tagOf)).toBe("A");
    expect(await linkElement.getAttribute("href")).toBe(themeDefaultsValues.linkHref);
    expect(await styleOf(link, "height")).toBe(
      expectedLiteral(`--osechi-control-height-${themeDefaultsValues.linkSize}`),
    );

    await located(screen, switchVariant).click();

    await expect.poll(() => variantOf(fromTheme)).toBe(themeDefaultsValues.variant);
    await expect(field).toHaveValue(typed);
    expect(await browser.evaluate(focusedLabel)).toBe(themeDefaultsNames.keptInput);
  });

  test("a Button takes the colour of the theme's styles, and the c of one Button wins over it", async ({
    styleOf,
  }) => {
    const colourOf = (name: string) => styleOf({ role: "button", name }, "color");
    expect(await colourOf(themeDefaultsNames.themeColour)).toBe(themeDefaultsValues.themeColour);
    expect(await colourOf(themeDefaultsNames.ownColour)).toBe(themeDefaultsValues.ownColour);
  });
});
