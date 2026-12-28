import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { styleOf } from "#/tests/support/style-of.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/ScrollAreaSection.tsx"));

const component = "ScrollArea";

function boxOf(element: Element) {
  const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
  return { left, right, top, bottom, width, height };
}

const middleOf = ({ left, top, width, height }: ReturnType<typeof boxOf>) =>
  [left + width / 2, top + height / 2] as const;

describe("ScrollArea in a freshly hydrated page", () => {
  test("the wheel, the thumb, the track and the keyboard scroll it, and it tells which edge it reached", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "scroll-area", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "scroll-area");
    const area = section.getByTestId("scroll-area");
    const viewport = section.getByRole("region", { name: "Releases", exact: true });
    const scrollbar = area.locator('.osechi-ScrollArea-scrollbar[data-orientation="vertical"]');
    const thumb = scrollbar.locator(".osechi-ScrollArea-thumb");
    const edge = section.getByTestId("scroll-area-edge");
    const scrollTop = () => viewport.evaluate((element) => element.scrollTop);

    await caption(browser, component, "Mouse wheel: the list scrolls and the thumb follows it.");
    const start = await thumb.evaluate(boxOf);
    await page.mouse.move(...middleOf(await viewport.evaluate(boxOf)));
    await page.mouse.wheel(0, 120);
    await expect.poll(scrollTop).toBeGreaterThan(0);
    await expect.poll(async () => (await thumb.evaluate(boxOf)).top).toBeGreaterThan(start.top);

    await caption(browser, component, "Thumb: dragged to the end, the list is at its end.");
    const [x, y] = middleOf(await thumb.evaluate(boxOf));
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 300, { steps: 10 });
    await page.mouse.up();
    await expect.poll(() => edge.textContent()).toBe("bottom");
    const end = await scrollTop();

    await caption(browser, component, "Track: a press takes the thumb to the pointer.");
    const thumbMiddle = async () => middleOf(await thumb.evaluate(boxOf))[1];
    const track = await scrollbar.evaluate(boxOf);
    const pressed = Math.round(track.top + 40);
    await page.mouse.move(track.left + track.width / 2, pressed);
    await page.mouse.down();
    await expect.poll(thumbMiddle).toBeCloseTo(pressed, 0);
    expect(await scrollTop()).toBeLessThan(end);
    await caption(browser, component, "Still pressed: the thumb goes with the pointer.");
    const dragged = Math.round(track.top + track.height / 2);
    await page.mouse.move(track.left + track.width / 2, dragged, { steps: 10 });
    await expect.poll(thumbMiddle).toBeCloseTo(dragged, 0);
    await page.mouse.up();

    await caption(browser, component, "Keyboard: Home goes to the start and End to the end.");
    await viewport.focus();
    await page.keyboard.press("Home");
    await expect.poll(() => edge.textContent()).toBe("top");
    await page.keyboard.press("End");
    await expect.poll(() => edge.textContent()).toBe("bottom");
  });

  test("each setting changes the scrollbars, the room for them and the edges", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "scroll-area", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "scroll-area");
    const area = section.getByTestId("scroll-area");
    const viewport = section.getByRole("region", { name: "Releases", exact: true });
    const scrollbars = area.locator(".osechi-ScrollArea-scrollbar");
    const vertical = area.locator('.osechi-ScrollArea-scrollbar[data-orientation="vertical"]');
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const opacity = () => styleOf(vertical, "opacity");

    await caption(browser, component, "Always show scrollbars: before (on). Both show at rest.");
    await expect.poll(opacity).toBe("1");
    await toggle("Always show scrollbars");
    await expect.poll(opacity).toBe("0");
    await caption(browser, component, "Always show scrollbars: after (off). None shows at rest.");
    await page.mouse.move(...middleOf(await viewport.evaluate(boxOf)));
    await expect.poll(opacity).toBe("1");
    await caption(browser, component, "Pointer over the list: the scrollbars show.");
    await toggle("Always show scrollbars");

    await caption(browser, component, "Fade the edges: before (off). The list ends abruptly.");
    const mask = () => viewport.evaluate((element) => getComputedStyle(element).maskImage);
    expect(await mask()).toBe("none");
    await toggle("Fade the edges");
    await caption(browser, component, "Fade the edges: after (on). The bottom and the right fade.");
    expect(await mask()).toContain("linear-gradient");
    await expect.poll(() => viewport.getAttribute("data-fade-bottom")).toBe("");
    expect(await viewport.getAttribute("data-fade-top")).toBeNull();

    const room = () => viewport.evaluate((element) => getComputedStyle(element).paddingRight);
    await caption(browser, component, "Room for scrollbars: before (off). They sit on the text.");
    expect(await room()).toBe("0px");
    await toggle("Room for scrollbars");
    await caption(
      browser,
      component,
      "Room for scrollbars: after (on). The text stops beside them.",
    );
    expect(await room()).toBe("12px");

    await caption(browser, component, "Thick scrollbars: before (off). They are 12 px thick.");
    expect((await sizeOf(vertical)).width).toBe(12);
    await toggle("Thick scrollbars");
    await caption(browser, component, "Thick scrollbars: after (on). They are 20 px thick.");
    expect((await sizeOf(vertical)).width).toBe(20);

    await caption(browser, component, "Scrollbar on the left: before (off). It is on the right.");
    expect((await vertical.evaluate(boxOf)).right).toBe((await area.evaluate(boxOf)).right);
    await toggle("Scrollbar on the left");
    await caption(browser, component, "Scrollbar on the left: after (on). It is on the left.");
    expect((await vertical.evaluate(boxOf)).left).toBe((await area.evaluate(boxOf)).left);

    await caption(browser, component, "Vertical only: before (off). There are two scrollbars.");
    expect(await scrollbars.count()).toBe(2);
    await toggle("Vertical only");
    await caption(browser, component, "Vertical only: after (on). The vertical one is left.");
    expect(await scrollbars.count()).toBe(1);
  });

  test("the autosize area grows with its messages up to its maximum, then scrolls and says so", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "scroll-area", component);
    const section = inSection(playwrightPage(hydrated), "scroll-area");
    const area = section.getByTestId("scroll-area-autosize");
    const overflows = section.getByTestId("scroll-area-overflows");
    const height = async () => (await sizeOf(area)).height;
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();

    await caption(browser, component, "Two messages: the area is as tall as they are.");
    expect(await height()).toBeLessThan(140);
    expect(await overflows.textContent()).toBe("no");
    await press("Add messages");
    await caption(browser, component, "Eight messages: the area stops at 140 px and scrolls.");
    expect(await height()).toBe(140);
    await expect.poll(() => overflows.textContent()).toBe("yes");
    await press("Clear messages");
    await caption(browser, component, "Two messages again: the area is small again.");
    await expect.poll(() => overflows.textContent()).toBe("no");
    expect(await height()).toBeLessThan(140);
  });

  test("the depth of the fade and what happens at an end of the list have settings", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "scroll-area", component);
    const section = inSection(playwrightPage(hydrated), "scroll-area");
    const viewport = section.getByRole("region", { name: "Releases", exact: true });
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const mask = () => viewport.evaluate((element) => getComputedStyle(element).maskImage);

    await press("Fade the edges");
    await caption(browser, component, "Fade further in: before (off). A narrow edge fades.");
    const narrow = await mask();
    await press("Fade further in");
    await caption(browser, component, "Fade further in: after (on). 80 px of the edge fade.");
    expect(await mask()).not.toBe(narrow);

    const atTheEnds = () =>
      viewport.evaluate((element) => getComputedStyle(element).overscrollBehaviorY);
    await caption(browser, component, "Keep the page still at the ends: before (off).");
    expect(await atTheEnds()).toBe("auto");
    await press("Keep the page still at the ends");
    await caption(browser, component, "Keep the page still at the ends: after (on).");
    expect(await atTheEnds()).toBe("contain");
  });

  test("a list opens again where it was", async ({ browser, hydrated }) => {
    await focusOn(browser, "scroll-area", component);
    const section = inSection(playwrightPage(hydrated), "scroll-area");
    const viewport = section.getByRole("region", { name: "Releases", exact: true });
    const position = section.getByTestId("scroll-area-position");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const scrollTop = () => viewport.evaluate((element) => Math.round(element.scrollTop));
    const leftToScroll = () =>
      viewport.evaluate((element) =>
        Math.round(element.scrollHeight - element.clientHeight - element.scrollTop),
      );

    await press("Go to the first release");
    await expect.poll(leftToScroll).toBe(0);
    await expect.poll(() => section.getByTestId("scroll-area-edge").textContent()).toBe("bottom");
    await viewport.evaluate((element) => element.scrollTo({ top: 200 }));
    await expect.poll(() => position.textContent()).toBe("200");
    await caption(browser, component, "Before it closes, the list is scrolled down by 200 px.");
    await press("Close the list");
    await expect.poll(() => viewport.count()).toBe(0);
    await press("Open it where it was");
    await expect.poll(scrollTop).toBe(200);
    await caption(browser, component, "After it opens again, it is where it was.");
  });
});
