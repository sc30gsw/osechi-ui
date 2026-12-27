import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { hookExample } from "#/tests/support/hook-example.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ScreenScrollHooksSection.tsx"));

const sectionId = "screen-scroll-hooks";
const scrollBy = (page: Page, pixels: number) =>
  page.evaluate(
    (distance) =>
      new Promise<void>((done) => {
        window.addEventListener("scroll", () => done(), { once: true });
        window.scrollBy(0, distance);
      }),
    pixels,
  );
const scrollToTop = (page: Page) => page.evaluate(() => window.scrollTo(0, 0));

describe("the screen and scroll hooks on a freshly hydrated page", () => {
  test("createElementSize follows the size of a box, with its padding and border when asked", async ({
    hydrated,
  }) => {
    const hook = "createElementSize";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads, field, example } = hookExample(hydrated, sectionId, hook);

    await reads("Width", "198");
    await reads("Height", "78");
    await caption(hydrated, hook, "Before: the text of the box has 198 by 78 pixels.");
    const asADragLeavesIt = (box: HTMLElement) => box.style.setProperty("width", "280px");
    await example.getByText("Drag my corner", { exact: true }).evaluate(asADragLeavesIt);
    await reads("Width", "238");
    await press("Make it wider");
    await reads("Width", "278");
    await field("Count padding and border too").check();
    await reads("Width", "320");
    await reads("Height", "120");
    await caption(hydrated, hook, "After a wider box, padding and border counted: 320 by 120.");
  });

  test("createResizeObserver tells where the content of a box starts and how large it is", async ({
    hydrated,
  }) => {
    const hook = "createResizeObserver";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads } = hookExample(hydrated, sectionId, hook);

    await reads("Left and top", "10, 10");
    await reads("Width and height", "220, 100");
    await caption(hydrated, hook, "Before: 10 pixels of padding.");
    await press("Change the padding");
    await reads("Left and top", "30, 30");
    await reads("Width and height", "180, 60");
    await caption(hydrated, hook, "After 30 pixels of padding: the content is smaller.");
  });

  test("createViewportSize follows the size of the window", async ({ hydrated }) => {
    const hook = "createViewportSize";
    await focusOn(hydrated, sectionId, hook);
    const { page, reads } = hookExample(hydrated, sectionId, hook);

    await page.setViewportSize({ width: 1000, height: 700 });
    await reads("Width", "1000");
    await caption(hydrated, hook, "Before: the window is 1000 by 700.");
    await page.setViewportSize({ width: 800, height: 600 });
    await reads("Width", "800");
    await reads("Height", "600");
    await caption(hydrated, hook, "After a smaller window: 800 by 600.");
  });

  test("createMediaQuery follows the window for one query and the system for another", async ({
    hydrated,
  }) => {
    const hook = "createMediaQuery";
    await focusOn(hydrated, sectionId, hook);
    const { page, press, reads } = hookExample(hydrated, sectionId, hook);

    await page.setViewportSize({ width: 1000, height: 700 });
    await reads("Matches", "true");
    await caption(hydrated, hook, "Before: the window is wide.");
    await page.setViewportSize({ width: 800, height: 700 });
    await reads("Matches", "false");
    await hydrated.emulateMedia({ reducedMotion: "reduce" });
    await press("Does the system want less motion?");
    await reads("Matches", "true");
    await hydrated.emulateMedia({ reducedMotion: "no-preference" });
    await reads("Matches", "false");
    await caption(hydrated, hook, "After a narrow window and motion allowed: no match.");
  });

  test("createInViewport tells when a card scrolls into view", async ({ hydrated }) => {
    const hook = "createInViewport";
    await focusOn(hydrated, sectionId, hook);
    const { reads, field, example } = hookExample(hydrated, sectionId, hook);

    await example.scrollIntoViewIfNeeded();
    await reads("Dessert", "out of view");
    await caption(hydrated, hook, "Before: the dessert is further down.");
    await field("Menu to scroll").evaluate((menu) => menu.scrollTo(0, menu.scrollHeight));
    await reads("Dessert", "in view");
    await caption(hydrated, hook, "After a scroll to the end: it is in view.");
  });

  test("createIntersection tells how much of a photo is inside its list, and looks ahead when asked", async ({
    hydrated,
  }) => {
    const hook = "createIntersection";
    await focusOn(hydrated, sectionId, hook);
    const { reads, field, example } = hookExample(hydrated, sectionId, hook);

    await example.scrollIntoViewIfNeeded();
    await reads("Photo", "out of reach");
    await caption(hydrated, hook, "Before: the photo is 80 pixels below the list.");
    await field("Look 100 pixels ahead").check();
    await reads("Photo", "in reach");
    await reads("Percent in reach", "20");
    await caption(hydrated, hook, "After looking 100 pixels ahead: 20 percent is in reach.");
    await field("List to scroll").evaluate((list) => list.scrollTo(0, list.scrollHeight));
    await reads("Percent in reach", "100");
    await caption(hydrated, hook, "After a scroll to the end: all of it.");
  });

  test("createWindowScroll tells how far the page has scrolled and scrolls it", async ({
    hydrated,
  }) => {
    const hook = "createWindowScroll";
    await focusOn(hydrated, sectionId, hook);
    const { page, press, reads, field, example } = hookExample(hydrated, sectionId, hook);

    await field("Make the page longer").check();
    await scrollToTop(page);
    await reads("Down", "0");
    await caption(hydrated, hook, "Before: the page is at its top.");
    const start = await example.evaluate((group) => {
      group.scrollIntoView();
      return window.scrollY;
    });
    await reads("Down", String(Math.round(start)));
    await press("Down 500 pixels");
    await reads("Down", String(Math.round(start + 500)));
    await caption(hydrated, hook, "After a scroll and a press: 500 pixels further down.");
    await press("To the top");
    await reads("Down", "0");
  });

  test("createScrollDirection tells which way the page last scrolled", async ({ hydrated }) => {
    const hook = "createScrollDirection";
    await focusOn(hydrated, sectionId, hook);
    const { page, reads, field } = hookExample(hydrated, sectionId, hook);

    await field("Make the page longer").check();
    await scrollBy(page, 300);
    await reads("Last scroll", "down");
    await caption(hydrated, hook, "Before: the page scrolled down.");
    await scrollBy(page, -100);
    await reads("Last scroll", "up");
    await caption(hydrated, hook, "After a scroll back: up.");
  });

  test("createHeadroom hides a header as the page goes down, brings it back and calls as it does", async ({
    hydrated,
  }) => {
    const hook = "createHeadroom";
    await focusOn(hydrated, sectionId, hook, [], "bottom");
    const { page, reads, field, example } = hookExample(hydrated, sectionId, hook);
    const header = example.getByText("Osechi", { exact: true });

    await field("Make the page longer").check();
    await field("Show the header at the top of the window").check();
    await scrollToTop(page);
    await reads("Percent showing", "100");
    await caption(hydrated, hook, "Before: the header shows at the top of the page.");
    await page.evaluate(() => window.scrollTo(0, 1000));
    await reads("Header", "hidden");
    await reads("Last calls", "onPin, onFix, onRelease");
    await expect.poll(async () => (await header.boundingBox())?.y).toBeLessThan(0);
    await scrollBy(page, -50);
    await reads("Percent showing", "50");
    await caption(hydrated, hook, "After 1000 pixels down and 50 up: half of the header shows.");
    await scrollBy(page, -50);
    await reads("Percent showing", "100");
    await field("Hide it over 400 pixels, not 100").check();
    await reads("Percent showing", "0");
    await scrollBy(page, -100);
    await reads("Percent showing", "25");
    await caption(hydrated, hook, "After 100 pixels up at the slower setting: a quarter shows.");
  });
});
