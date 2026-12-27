import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { colorSchemeId, schemeButtons, schemeTexts } from "#/src/sections/color-scheme-setups.ts";

const test = base.extend(showsOnly("../src/sections/ColorSchemeSection.tsx"));
const component = "Box lightHidden and darkHidden";

test("a Box with both lightHidden and darkHidden stays hidden as the page switches between light and dark, where a Box with one of them shows in the other scheme", async ({
  browser,
  hydrated,
}) => {
  await focusOn(browser, colorSchemeId, component);
  const section = inSection(playwrightPage(hydrated), colorSchemeId);
  const hiddenInBoth = section.getByText(schemeTexts.hiddenInBoth, { exact: true });
  const shows = async (scheme: "light" | "dark") => {
    await expect
      .poll(() => section.getByText(schemeTexts.shownInLight, { exact: true }).isVisible())
      .toBe(scheme === "light");
    expect(await section.getByText(schemeTexts.shownInDark, { exact: true }).isVisible()).toBe(
      scheme === "dark",
    );
    expect(await hiddenInBoth.count(), "the Box with both props is on the page").toBe(1);
    expect(await hiddenInBoth.isVisible()).toBe(false);
  };

  await section.getByRole("button", { name: schemeButtons.light, exact: true }).click();
  await caption(
    browser,
    component,
    "Step 1. Before, in light: of the Boxes above the input, only the one with darkHidden shows. The Box with both props is hidden.",
  );
  await shows("light");

  await section.getByRole("button", { name: schemeButtons.dark, exact: true }).click();
  await caption(
    browser,
    component,
    "Step 2. After pressing Dark: of these, only those with lightHidden show. The Box with both props is still hidden.",
  );
  await shows("dark");
});

test("a Box with lightHidden and a display in its style is hidden in light and shows with that display in dark", async ({
  browser,
  hydrated,
}) => {
  await focusOn(browser, colorSchemeId, component);
  const section = inSection(playwrightPage(hydrated), colorSchemeId);
  const box = section.getByText(schemeTexts.flexShownInDark, { exact: true });
  const display = () => box.evaluate((element) => getComputedStyle(element).display);

  await section.getByRole("button", { name: schemeButtons.light, exact: true }).click();
  await caption(
    browser,
    component,
    "Before, in light: the Box with display in its style is hidden.",
  );
  await expect.poll(display).toBe("none");

  await section.getByRole("button", { name: schemeButtons.dark, exact: true }).click();
  await caption(
    browser,
    component,
    "After pressing Dark: it shows, with the display it was given.",
  );
  await expect.poll(display).toBe("flex");
});
