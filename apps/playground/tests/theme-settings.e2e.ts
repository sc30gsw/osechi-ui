import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  themeSettingsHero,
  themeSettingsId,
  themeSettingsNames,
  themeSettingsPrefix,
  themeSettingsSwitches,
} from "#/src/sections/theme-settings-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

const component = "OsechiProvider theme settings";

type Setting = keyof typeof themeSettingsSwitches;

function buttonOf(page: Page, name: string) {
  return inSection(page, themeSettingsId).getByRole("button", { name, exact: true });
}

async function press(page: Page, setting: Setting, pressed: boolean): Promise<void> {
  const control = buttonOf(page, themeSettingsSwitches[setting]);
  await control.click();
  await expect.poll(() => control.getAttribute("aria-pressed")).toBe(String(pressed));
}

async function shown(page: Page) {
  const section = inSection(page, themeSettingsId);
  const read = (element: Element, name: string) => getComputedStyle(element).getPropertyValue(name);
  const button = buttonOf(page, themeSettingsNames.button);
  const text = section.getByText(themeSettingsNames.text, { exact: true });
  const hero = section.getByRole("group", { name: themeSettingsNames.hero });
  return {
    button: await button.evaluate(read, "font-weight"),
    text: await text.evaluate(read, "font-weight"),
    cursor: await button.evaluate(read, "cursor"),
    smoothing: await text.evaluate(read, "--osechi-font-smoothing-webkit"),
    hero: await hero.evaluate(read, "min-height"),
  };
}

async function partNames(page: Page): Promise<string | null> {
  await buttonOf(page, themeSettingsNames.read).click();
  return inSection(page, themeSettingsId)
    .getByRole("status", { name: themeSettingsNames.partNames })
    .textContent();
}

type Shown = Awaited<ReturnType<typeof shown>>;

const plain: Shown = {
  button: "500",
  text: "400",
  cursor: "pointer",
  smoothing: "",
  hero: themeSettingsHero.off,
};

function inPixels({ hero, ...rest }: Shown): Shown {
  return { ...rest, hero: `${Number.parseFloat(hero) * 16}px` };
}

describe("the Theme settings section in a freshly hydrated page", () => {
  test("each switch gives the provider one setting, the parts below it take it, and pressing it again takes it back", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, themeSettingsId, component);
    const page = playwrightPage(hydrated);
    await caption(
      browser,
      component,
      "Step 1. Before: the button's label weighs 500, the text 400, the button takes the pointer cursor and the hero is 3rem tall.",
    );
    expect(await shown(page)).toEqual(inPixels(plain));

    await press(page, "fontWeights", true);
    await caption(
      browser,
      component,
      "Step 2. After fontWeights: the label weighs 800, the text 300.",
    );
    expect(await shown(page)).toEqual(inPixels({ ...plain, button: "800", text: "300" }));
    await press(page, "fontWeights", false);

    await press(page, "cursorType", true);
    await caption(
      browser,
      component,
      "Step 3. After cursorType: the button takes the default cursor.",
    );
    expect(await shown(page)).toEqual(inPixels({ ...plain, cursor: "default" }));
    await press(page, "cursorType", false);

    await press(page, "fontSmoothing", true);
    expect(await shown(page)).toEqual(inPixels({ ...plain, smoothing: "antialiased" }));
    await press(page, "fontSmoothing", false);

    await press(page, "other", true);
    await caption(
      browser,
      component,
      "Step 4. After other.heroHeight changes: the hero is 7rem tall, for its style reads the theme.",
    );
    expect(await shown(page)).toEqual(inPixels({ ...plain, hero: themeSettingsHero.on }));
    await press(page, "other", false);

    expect(await partNames(page)).toContain("osechi-Button-root");
    await press(page, "classNamesPrefix", true);
    expect(await partNames(page)).toContain(`${themeSettingsPrefix}-Button-root`);
    await caption(
      browser,
      component,
      `Step 5. After classNamesPrefix: the parts are named ${themeSettingsPrefix}-Button-….`,
    );
    await press(page, "withStaticClasses", true);
    expect(await partNames(page)).not.toContain("Button");
    await caption(
      browser,
      component,
      "Step 6. After withStaticClasses is turned off: no part carries its name, and the look stays.",
    );
    await press(page, "withStaticClasses", false);
    await press(page, "classNamesPrefix", false);
    expect(await partNames(page)).toContain("osechi-Button-root");
    expect(await shown(page), "every setting taken back").toEqual(inPixels(plain));
    await caption(browser, component, "Step 7. With every setting off again, all is as before.");
  });
});
