import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  themeSettingsClasses,
  themeSettingsFont,
  themeSettingsHero,
  themeSettingsDisabledOpacity,
  themeSettingsId,
  themeSettingsNames,
  themeSettingsOwnSize,
  themeSettingsPrefix,
  themeSettingsScale,
  themeSettingsSwitches,
} from "#/src/sections/theme-settings-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/ThemeSettingsSection.tsx"));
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

type Look = { ring: string; width: string; transform: string };

async function lookOf(page: Page): Promise<Look> {
  return buttonOf(page, themeSettingsNames.button).evaluate(async (element) => {
    await Promise.all(element.getAnimations().map((animation) => animation.finished));
    const { outlineStyle, outlineWidth, transform } = getComputedStyle(element);
    return { ring: outlineStyle, width: outlineWidth, transform };
  });
}

async function whilePressed(page: Page): Promise<Look> {
  const button = buttonOf(page, themeSettingsNames.button);
  await button.scrollIntoViewIfNeeded();
  const box = await button.boundingBox();
  if (box === null) throw new Error("The button has no box to press.");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect.poll(() => button.evaluate((element) => element.matches(":active"))).toBe(true);
  const look = await lookOf(page);
  await page.mouse.up();
  return look;
}

async function atTheKeyboard(page: Page): Promise<Look> {
  await buttonOf(page, themeSettingsNames.shade).focus();
  await page.keyboard.press("Shift+Tab");
  await expect
    .poll(() =>
      buttonOf(page, themeSettingsNames.button).evaluate((element) =>
        element.matches(":focus-visible"),
      ),
    )
    .toBe(true);
  return lookOf(page);
}

describe("the focus and press looks of the Theme settings section", () => {
  test("focusRing sets when the ring shows, and the two class names give the app's own look in its place", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, themeSettingsId, component);
    const page = playwrightPage(hydrated);
    const button = buttonOf(page, themeSettingsNames.button);

    const plainPress = await whilePressed(page);
    await button.focus();
    expect((await lookOf(page)).ring, "no ring after a press").toBe("none");
    expect(plainPress.transform, "a press shrinks the button").toMatch(/^matrix\(0\.9/);
    expect(await atTheKeyboard(page)).toMatchObject({ ring: "solid", width: "2px" });
    await caption(browser, component, "Step 1. Before: the keyboard's focus shows the ring.");

    await press(page, "focusRingNever", true);
    expect((await atTheKeyboard(page)).ring).toBe("none");
    await caption(browser, component, "Step 2. After focusRing is never: no ring.");
    await press(page, "focusRingNever", false);

    await press(page, "focusClassName", true);
    expect(await atTheKeyboard(page)).toMatchObject({ ring: "dashed", width: "4px" });
    await caption(browser, component, "Step 3. After focusClassName: the app's dashed line.");
    await press(page, "focusClassName", false);

    await press(page, "activeClassName", true);
    expect((await whilePressed(page)).transform).toBe("matrix(1, 0, 0, 1, 0, 6)");
    await caption(browser, component, "Step 4. After activeClassName: a press moves it down.");
    expect(await button.getAttribute("class")).toContain(themeSettingsClasses.press);
    await press(page, "activeClassName", false);
    expect(await button.getAttribute("class")).not.toContain(themeSettingsClasses.press);

    await press(page, "focusRingAlways", true);
    await whilePressed(page);
    await button.focus();
    expect((await lookOf(page)).ring).toBe("solid");
    await caption(browser, component, "Step 5. After focusRing is always: a press shows it too.");
  });
});

describe("the names, the shades and the font of the Theme settings section", () => {
  test("a size under the app's own name, a twelfth shade and the theme's font reach a heading and a button", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, themeSettingsId, component);
    const page = playwrightPage(hydrated);
    const heading = inSection(page, themeSettingsId).getByRole("heading", {
      name: themeSettingsNames.heading,
    });
    const look = () =>
      heading.evaluate((element) => {
        const { paddingTop, fontSize, fontFamily } = getComputedStyle(element);
        return { paddingTop, fontSize, fontFamily };
      });
    const before = await look();
    expect(before.paddingTop).toBe("0px");
    expect(
      await buttonOf(page, themeSettingsNames.shade).evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      ),
      "the twelfth shade",
    ).toBe("rgb(58, 11, 11)");
    await caption(browser, component, "Step 1. Before: the button takes the twelfth shade.");

    await press(page, "ownSizes", true);
    expect(await look()).toEqual({
      ...before,
      paddingTop: themeSettingsOwnSize.spacing,
      fontSize: themeSettingsOwnSize.fontSize,
    });
    await caption(browser, component, "Step 2. The heading takes sizes under the app's own name.");
    await press(page, "ownSizes", false);

    await press(page, "fontFamily", true);
    expect((await look()).fontFamily).toBe(themeSettingsFont);
    await caption(browser, component, "Step 3. The theme's font reaches the heading.");
    await press(page, "fontFamily", false);
    expect(await look()).toEqual(before);
  });

  test("a component reads the theme of its provider, over the page's theme and the library's own sizes", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, themeSettingsId, component);
    const page = playwrightPage(hydrated);
    const readout = () =>
      inSection(page, themeSettingsId)
        .getByRole("status", { name: themeSettingsNames.readout })
        .textContent();
    const text = (hero: string) =>
      `The hero is ${hero} tall. The medium space of the page is 36px, and the library's large one is 20px.`;
    expect(await readout()).toBe(text(themeSettingsHero.off));
    await caption(browser, component, "Step 1. Before: the last line reads the theme.");

    await press(page, "other", true);
    expect(await readout()).toBe(text(themeSettingsHero.on));
    await caption(browser, component, "Step 2. The hero grows, and the line reads its new height.");
    await press(page, "other", false);
    expect(await readout()).toBe(text(themeSettingsHero.off));
  });

  test("breakpoints give a name of the library's another width and add one of the app's own", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, themeSettingsId, component);
    const page = playwrightPage(hydrated);
    const columns = () =>
      inSection(page, themeSettingsId)
        .getByRole("group", { name: themeSettingsNames.dishes })
        .evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length);
    expect(await columns()).toBe(3);
    await caption(browser, component, "Step 1. Before: three columns from the library's md, 62em.");

    await press(page, "breakpoints", true);
    expect(await columns()).toBe(2);
    await caption(
      browser,
      component,
      "Step 2. md now starts at 120em, so the page is at the app's own banquet: two columns.",
    );

    await press(page, "breakpoints", false);
    expect(await columns()).toBe(3);
    await caption(browser, component, "Step 3. The three columns are back.");
  });

  test("scale draws the button and the text half as large again, and leaves the app's own length", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, themeSettingsId, component);
    const page = playwrightPage(hydrated);
    const sizes = async () => {
      const button = await buttonOf(page, themeSettingsNames.button).evaluate((element) => {
        const { fontSize, height, paddingLeft } = getComputedStyle(element);
        return [fontSize, height, paddingLeft].map((size) => Number.parseFloat(size));
      });
      const hero = await inSection(page, themeSettingsId)
        .getByRole("group", { name: themeSettingsNames.hero })
        .evaluate((element) => getComputedStyle(element).minHeight);
      return { button, hero };
    };
    const before = await sizes();
    await caption(browser, component, "Step 1. Before: the library's own sizes.");

    await press(page, "scale", true);
    expect(await sizes()).toEqual({
      button: before.button.map((size) => size * themeSettingsScale),
      hero: before.hero,
    });
    await caption(browser, component, "Step 2. The button and the text are half as large again.");

    await press(page, "scale", false);
    expect(await sizes()).toEqual(before);
    await caption(browser, component, "Step 3. The sizes are back.");
  });
  test("disabledOpacity draws the disabled button fainter, and leaves the others opaque", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, themeSettingsId, component);
    const page = playwrightPage(hydrated);
    const opacities = async () =>
      Promise.all(
        [themeSettingsNames.soldOut, themeSettingsNames.button].map(async (name) =>
          buttonOf(page, name).evaluate((element) => getComputedStyle(element).opacity),
        ),
      );
    expect(await opacities()).toEqual(["0.5", "1"]);
    await caption(
      browser,
      component,
      "Step 1. Before: the disabled button is at the library's 0.5.",
    );

    await press(page, "disabledOpacity", true);
    expect(await opacities()).toEqual([String(themeSettingsDisabledOpacity), "1"]);
    await caption(
      browser,
      component,
      "Step 2. The disabled button is at 0.25, and the others stay.",
    );

    await press(page, "disabledOpacity", false);
    expect(await opacities()).toEqual(["0.5", "1"]);
    await caption(browser, component, "Step 3. The library's 0.5 is back.");
  });
});
