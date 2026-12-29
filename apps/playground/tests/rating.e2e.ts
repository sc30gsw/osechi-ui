import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { ratingNames, ratingSectionId, ratingTexts } from "#/src/sections/rating-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import type { Page } from "playwright";

const test = base.extend(showsOnly("../src/sections/RatingSection.tsx"));

const component = "Rating";

function partsOf(page: Page) {
  const section = inSection(page, ratingSectionId);
  const group = (name: string) => section.getByRole("radiogroup", { name, exact: true });
  const radio = (name: string, rating: string) =>
    group(name).getByRole("radio", { name: rating, exact: true });
  return {
    section,
    group,
    radio,
    filled: (name: string) => () => group(name).locator("svg[data-filled]").count(),
    said: (name: string) => () => section.getByRole("status", { name, exact: true }).textContent(),
    button: (name: string) => section.getByRole("button", { name, exact: true }),
  };
}

describe("the ratings of the playground", () => {
  test("a mouse shows the stars up to it, a press rates, and a press on the same star clears", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, ratingSectionId, component);
    const { radio, filled, said } = partsOf(playwrightPage(hydrated));
    const { tea } = ratingNames;
    expect(await filled(tea)()).toBe(2);
    await caption(browser, component, "Before the mouse comes, the two stars of the value show.");

    await radio(tea, "4").hover();
    await expect.poll(filled(tea)).toBe(4);
    await expect.poll(said(ratingTexts.hovered)).toBe("4");
    expect(await said(ratingTexts.asked)()).toBe("0");
    await caption(browser, component, "The mouse is on the fourth star. The app is not asked yet.");

    await radio(tea, "4").click();
    await expect.poll(said(ratingTexts.asked)).toBe("4");
    await radio(tea, "4").click();
    await expect.poll(said(ratingTexts.asked)).toBe("0");
    await expect.poll(filled(tea)).toBe(0);
    await caption(
      browser,
      component,
      "After a second press with allowClear: a press on the same star empties them at once.",
    );
  });

  test("the arrow keys show the next half star, and Space asks for it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, ratingSectionId, component);
    const page = playwrightPage(hydrated);
    const { radio, filled } = partsOf(page);
    const { service } = ratingNames;
    await radio(service, "2.5").focus();
    await caption(browser, component, "Before the arrow keys: 2.5.");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect.poll(filled(service)).toBe(4);
    await expect.poll(() => radio(service, "2.5").isChecked()).toBe(true);
    await caption(browser, component, "Two arrow keys show 3.5. The rating is still 2.5.");
    await page.keyboard.press("Space");
    await expect.poll(() => radio(service, "3.5").isChecked()).toBe(true);
    await caption(browser, component, "After Space: the rating is 3.5.");
  });

  test("own symbols, an average that only shows, and a form that sends the rating and takes it back", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, ratingSectionId, component);
    const { section, group, radio, filled, said, button } = partsOf(playwrightPage(hydrated));
    const { mood, average, locked, review } = ratingNames;
    expect(await group(mood).textContent()).toBe("⚪⚪⚪🙂⚪");
    await section.getByRole("img", { name: `${average}: 3.7`, exact: true }).waitFor();
    expect(await radio(locked, "4").isDisabled()).toBe(true);

    await radio(review, "5").click();
    await button(ratingTexts.send).click();
    await expect.poll(said(ratingTexts.sent)).toBe("5");
    await caption(browser, component, "Before the reset: the form sent 5.");
    await button(ratingTexts.back).click();
    await expect.poll(filled(review)).toBe(1);
    await caption(browser, component, "After the reset: it brings back the first rating.");
  });
});
