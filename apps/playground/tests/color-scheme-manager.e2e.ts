import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import {
  colorSchemeId,
  colorSchemeSection,
  memorySection,
  playgroundColorSchemeKey,
  schemeButtons,
  schemeTexts,
} from "#/src/sections/color-scheme-setups.ts";

const component = "OsechiProvider colorSchemeManager";
const ownerAttribute = "data-osechi-color-scheme";

describe("the colour-scheme manager of a provider in a freshly hydrated page", () => {
  test("a manager of the reference's shape holds the scheme a provider sets and gives the default back when it is cleared", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorSchemeId, component);
    const page = playwrightPage(hydrated);
    const memory = page.locator(`section[aria-label="${memorySection}"]`);
    const page2 = page.locator(`section[aria-label="${colorSchemeSection}"]`);
    const chosen = memory.getByLabel(schemeTexts.memoryChosen);
    const held = memory.getByLabel(schemeTexts.memoryHeld);

    await caption(
      browser,
      component,
      "Step 1. Before: the memory section holds nothing and shows light.",
    );
    await expect.poll(() => chosen.textContent()).toBe("light");
    await expect.poll(() => held.textContent()).toBe(schemeTexts.memoryNothing);
    await expect.poll(() => memory.getAttribute(ownerAttribute)).toBe("light");

    await memory.getByRole("button", { name: schemeButtons.memoryDark }).click();
    await caption(
      browser,
      component,
      "Step 2. After pressing Dark: the manager holds dark and the section's data-osechi-color-scheme is dark.",
    );
    await expect.poll(() => chosen.textContent()).toBe("dark");
    await expect.poll(() => held.textContent()).toBe("dark");
    await expect.poll(() => memory.getAttribute(ownerAttribute)).toBe("dark");

    await memory.getByRole("button", { name: schemeButtons.memoryClear }).click();
    await caption(
      browser,
      component,
      "Step 3. After pressing Clear: the manager holds nothing and the section is back to light, as it was before.",
    );
    await expect.poll(() => chosen.textContent()).toBe("light");
    await expect.poll(() => held.textContent()).toBe(schemeTexts.memoryNothing);
    await expect.poll(() => memory.getAttribute(ownerAttribute)).toBe("light");

    await page2.getByRole("button", { name: schemeButtons.dark }).click();
    await caption(
      browser,
      component,
      "Step 4. After pressing Dark on the page's own provider: local storage keeps dark and the page shows dark.",
    );
    await expect.poll(() => page2.getByLabel(schemeTexts.chosen).textContent()).toBe("dark");
    expect(await page.evaluate((key) => localStorage.getItem(key), playgroundColorSchemeKey)).toBe(
      "dark",
    );
    await expect.poll(() => page.locator("html").getAttribute(ownerAttribute)).toBe("dark");

    await page2.getByRole("button", { name: schemeButtons.clear }).click();
    await caption(
      browser,
      component,
      "Step 5. After pressing Clear: local storage keeps nothing and the page is back to its default, as it was before.",
    );
    expect(
      await page.evaluate((key) => localStorage.getItem(key), playgroundColorSchemeKey),
    ).toBeNull();
  });
});
