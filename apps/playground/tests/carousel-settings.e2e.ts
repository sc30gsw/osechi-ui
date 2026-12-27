import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  carouselSettingsId,
  carouselSettingsNames,
} from "#/src/sections/carousel-settings-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { pressKey } from "#/tests/support/press-key.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/CarouselSettingsSection.tsx"));

const component = "Carousel";

describe("the Carousel settings in a freshly hydrated page", () => {
  test("a carousel starts at a later slide, and a progress bar of the page follows its slides", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, carouselSettingsId, component);
    const section = inSection(playwrightPage(hydrated), carouselSettingsId);
    const tour = section.getByRole("region", { name: carouselSettingsNames.tour, exact: true });
    const bar = section.getByRole("progressbar", {
      name: carouselSettingsNames.progress,
      exact: true,
    });
    const shown = () => tour.getByRole("status").textContent();
    const progress = () => bar.getAttribute("aria-valuenow");

    await expect.poll(shown).toBe("Slide 3 of 6");
    await expect.poll(progress).toBe("40");
    await caption(browser, component, "Before: the third slide shows, and the bar is at 40%.");

    await tour.getByRole("button", { name: "Later room", exact: true }).click();
    await expect.poll(shown).toBe("Slide 4 of 6");
    await expect.poll(progress).toBe("60");
    await tour.getByRole("button", { name: "Earlier room", exact: true }).click();
    await expect.poll(progress).toBe("40");
    expect(await section.getByTestId("tour-requests").textContent()).toBe(
      "Asked for later rooms: 1, earlier rooms: 1",
    );
    await caption(browser, component, "One press of each arrow: the bar followed both.");

    await section.getByRole("button", { name: "Back to the gate", exact: true }).click();
    await expect.poll(shown).toBe("Slide 1 of 6");
    await expect.poll(progress).toBe("0");
    await caption(browser, component, "After: a button of the page shows the first slide.");
  });

  test("each setting of a carousel changes it at once", async ({ browser, hydrated }) => {
    await focusOn(browser, carouselSettingsId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, carouselSettingsId);
    const photos = section.getByRole("region", {
      name: carouselSettingsNames.settings,
      exact: true,
    });
    const shown = () => photos.getByRole("status").textContent();
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const button = (name: string) => photos.getByRole("button", { name, exact: true });
    const slides = photos.getByRole("group", { includeHidden: true });
    const firstTwo = () =>
      slides.evaluateAll((all) =>
        all.slice(0, 2).map((slide) => {
          const { top, bottom, width, height } = slide.getBoundingClientRect();
          return { top, bottom, width, height };
        }),
      );
    const heightOfTheFirst = async () => Math.round((await firstTwo())[0]?.height ?? Number.NaN);
    const widthOfTheFirst = async () => Math.round((await firstTwo())[0]?.width ?? Number.NaN);

    await expect.poll(shown).toBe("Slide 1 of 6");
    await caption(browser, component, "Two slides in view, with a gap taken from their size.");
    await expect.poll(widthOfTheFirst).toBe(152);
    await toggle("Gap added to the slide size");
    await expect.poll(widthOfTheFirst).toBe(160);
    await caption(browser, component, "Gap added: each slide keeps half the width.");
    await toggle("Gap added to the slide size");

    await toggle("Sized by its own width");
    await expect.poll(widthOfTheFirst).toBe(320);
    await caption(browser, component, "Sized by its own width: 320px is narrow, so one shows.");
    await toggle("Sized by its own width");
    await expect.poll(shown).toBe("Slide 1 of 6");

    await photos.getByRole("button", { name: "Show photo 3", exact: true }).click();
    await expect.poll(shown).toBe("Slide 3 of 6");
    await photos.getByRole("button", { name: "Show photo 1", exact: true }).click();
    await expect.poll(shown).toBe("Slide 1 of 6");

    await button("Next slide").focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(shown).toBe("Slide 2 of 6");
    await toggle("Arrow keys");
    await button("Next slide").focus();
    expect(await pressKey(page, "Home")).toBe(false);
    await caption(browser, component, "Arrow keys off: the Home key leaves the slide.");
    expect(await shown()).toBe("Slide 2 of 6");
    await toggle("Arrow keys");

    await toggle("Arrows");
    await expect.poll(() => button("Next slide").count()).toBe(0);
    await caption(browser, component, "Arrows off: only the indicators are left.");
    await toggle("Arrows");

    await toggle("From top to bottom");
    await expect
      .poll(async () => {
        const [first, second] = await firstTwo();
        return first !== undefined && second !== undefined && second.top >= first.bottom;
      })
      .toBe(true);
    await caption(browser, component, "From top to bottom: the second slide is below.");
    await expect.poll(heightOfTheFirst).toBe(112);
    await toggle("Gap added to the slide size");
    await expect.poll(heightOfTheFirst).toBe(120);
    await toggle("Gap added to the slide size");

    await toggle("Moves by itself");
    await button("Pause").click();
    await button("Play").waitFor();
    await caption(browser, component, "Moves by itself: its control has the names of the page.");
  });
});
