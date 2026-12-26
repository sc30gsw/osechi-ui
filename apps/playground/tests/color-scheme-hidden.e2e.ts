import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { colorSchemeId, schemeButtons, schemeTexts } from "#/src/sections/color-scheme-setups.ts";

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
    "Step 1. Before, in light: of the three Boxes above the input, only the one with darkHidden shows. The Box with both props is hidden.",
  );
  await shows("light");

  await section.getByRole("button", { name: schemeButtons.dark, exact: true }).click();
  await caption(
    browser,
    component,
    "Step 2. After pressing Dark: of the three, only the Box with lightHidden shows. The Box with both props is still hidden.",
  );
  await shows("dark");
});
