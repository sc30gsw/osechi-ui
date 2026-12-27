import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  carouselNames,
  carouselPlaces,
  carouselSectionId,
} from "#/src/sections/carousel-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/CarouselSection.tsx"));

const component = "Carousel";

describe("the Carousel section in a freshly hydrated page", () => {
  test("the controls and the indicators show other slides, and the page hears of each", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, carouselSectionId, component);
    const section = inSection(playwrightPage(hydrated), carouselSectionId);
    const photos = section.getByRole("region", { name: carouselNames.photos, exact: true });
    const passed = section.locator("output");

    await caption(browser, component, "Before: the first slide shows, and Previous is off.");
    await expect.poll(() => photos.getByRole("status").textContent()).toBe("Slide 1 of 7");
    const previous = photos.getByRole("button", { name: "Previous slide", exact: true });
    expect(await previous.getAttribute("aria-disabled")).toBe("true");

    await photos.getByRole("button", { name: "Next slide", exact: true }).click();
    await caption(browser, component, "After: one press of Next shows the second slide.");
    await expect.poll(() => photos.getByRole("status").textContent()).toBe("Slide 2 of 7");
    expect(await previous.getAttribute("aria-disabled")).toBe("false");
    expect(await passed.textContent()).toBe("1");

    await photos.getByRole("button", { name: "Go to slide 7", exact: true }).click();
    await caption(browser, component, "A press of the last indicator shows the last slide.");
    await expect.poll(() => photos.getByRole("status").textContent()).toBe("Slide 7 of 7");
    expect(await passed.textContent()).toBe("6");
  });

  test("an arrow key pressed on a link in a slide shows the next slide and moves focus to it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, carouselSectionId, component);
    const page = playwrightPage(hydrated);
    const photos = inSection(page, carouselSectionId).getByRole("region", {
      name: carouselNames.photos,
      exact: true,
    });
    await expect.poll(() => photos.getByRole("status").textContent()).toBe("Slide 1 of 7");

    await photos.getByRole("link").focus();
    await caption(browser, component, "Before: the link in the first slide has focus.");
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => photos.getByRole("status").textContent()).toBe("Slide 2 of 7");
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.textContent))
      .toBe(carouselPlaces[0]);
    await caption(browser, component, "After: the second slide shows and has focus.");
  });

  test("a carousel that loops goes from the first slide to the last", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, carouselSectionId, component);
    const round = inSection(playwrightPage(hydrated), carouselSectionId).getByRole("region", {
      name: carouselNames.round,
      exact: true,
    });
    await expect.poll(() => round.getByRole("status").textContent()).toBe("Slide 1 of 6");
    await caption(browser, component, "Before: the first slide of a carousel that loops.");

    await round.getByRole("button", { name: "Previous slide", exact: true }).click();
    await expect.poll(() => round.getByRole("status").textContent()).toBe("Slide 6 of 6");
    await caption(browser, component, "After: Previous shows the last slide.");
  });

  test("a carousel read from right to left puts Next on the left and moves its slides by three", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, carouselSectionId, component);
    const mirrored = inSection(playwrightPage(hydrated), carouselSectionId).getByRole("region", {
      name: carouselNames.rightToLeft,
      exact: true,
    });
    const next = mirrored.getByRole("button", { name: "Next slide", exact: true });
    const previous = mirrored.getByRole("button", { name: "Previous slide", exact: true });
    await expect.poll(() => mirrored.getByRole("status").textContent()).toBe("Slide 1 of 2");
    const leftOf = async (control: typeof next) => (await control.boundingBox())?.x ?? Number.NaN;
    await caption(browser, component, "The slides run from right to left, three in view.");
    expect(await leftOf(next)).toBeLessThan(await leftOf(previous));

    const turnOf = (control: typeof next) =>
      control.evaluate((button) =>
        getComputedStyle(button).getPropertyValue("--carousel-chevron-turn"),
      );
    expect([await turnOf(previous), await turnOf(next)]).toEqual(["-90deg", "90deg"]);

    await next.click();
    await expect.poll(() => mirrored.getByRole("status").textContent()).toBe("Slide 2 of 2");
    await caption(browser, component, "One press of Next, on the left, shows the last three.");
  });

  test("a carousel that moves by itself waits under the mouse, and its control stops and starts it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, carouselSectionId, component);
    const page = playwrightPage(hydrated);
    const photos = inSection(page, carouselSectionId).getByRole("region", {
      name: carouselNames.byThemselves,
      exact: true,
    });
    const shown = () => photos.getByRole("status").textContent();
    await photos.scrollIntoViewIfNeeded();
    await caption(browser, component, "The slides move on by themselves.");
    const first = await shown();
    await expect.poll(shown).not.toBe(first);

    const stop = photos.getByRole("button", { name: "Stop automatic slide show", exact: true });
    const start = photos.getByRole("button", { name: "Start automatic slide show", exact: true });
    await stop.hover();
    const held = await shown();
    await caption(browser, component, "They wait while the mouse is over them.");
    await page.waitForTimeout(2000);
    expect(await shown()).toBe(held);

    await stop.click();
    await page.mouse.move(0, 0);
    await caption(browser, component, "A press of the control stops them.");
    await page.waitForTimeout(2000);
    expect(await shown()).toBe(held);

    await start.click();
    await page.mouse.move(0, 0);
    await caption(browser, component, "Another press starts them again.");
    await expect.poll(shown).not.toBe(held);
  });

  test("a press on a touch screen darkens the control while it lasts", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, carouselSectionId, component);
    const page = playwrightPage(hydrated);
    if (browser.name === "chromium") {
      const session = await page.context().newCDPSession(page);
      await session.send("Emulation.setDeviceMetricsOverride", {
        width: 400,
        height: 800,
        deviceScaleFactor: 1,
        mobile: true,
      });
      await session.send("Emulation.setTouchEmulationEnabled", { enabled: true });
      expect(await page.evaluate(() => matchMedia("(hover: none)").matches)).toBe(true);
    }
    const next = inSection(page, carouselSectionId)
      .getByRole("region", { name: carouselNames.photos, exact: true })
      .getByRole("button", { name: "Next slide", exact: true });
    const background = () => next.evaluate((button) => getComputedStyle(button).backgroundColor);
    await page.mouse.move(0, 0);
    const atRest = await background();
    await caption(browser, component, "Before: Next at rest.");
    await next.hover();
    await page.mouse.down();
    await expect.poll(background).not.toBe(atRest);
    await caption(browser, component, "During the press: Next is darker and a little smaller.");
    await page.mouse.up();
    await page.mouse.move(0, 0);
    await expect.poll(background).toBe(atRest);
  });
});
