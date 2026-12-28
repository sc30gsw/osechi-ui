import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/ScrollHooksSection.tsx"));

const sectionId = "scroll-hooks";
const rowThirty = 29 * 32;
const areaHeight = 260;
const rowHeight = 32;

async function only(page: Page, name: string): Promise<Locator> {
  await page.evaluate(
    ([id, shown]) => {
      for (const group of document.querySelectorAll<HTMLElement>(`#${id} > [role=group]`)) {
        if (group.getAttribute("aria-label") !== shown) group.style.display = "none";
      }
    },
    [sectionId, name],
  );
  return inSection(page, sectionId).getByRole("group", { name, exact: true });
}

function scrollOf(element: Locator, side: "scrollLeft" | "scrollTop"): Promise<number> {
  return element.evaluate((node, name) => Math.round(node[name]), side);
}

async function middleOf(element: Locator): Promise<{ x: number; y: number }> {
  const box = await element.boundingBox();
  if (box === null) throw new Error("the element is not on the page");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

describe("the scroll hooks on a freshly hydrated page", () => {
  test("createScroller scrolls by its buttons and by a drag, opens no card at the end of a drag, and follows cards that come and go", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const name = "createScroller";
    await focusOn(browser, sectionId, name);
    const group = await only(page, name);
    const strip = group.getByTestId("scroller-strip");
    const back = group.getByRole("button", { name: "Back", exact: true });
    const next = group.getByRole("button", { name: "Next", exact: true });
    const opened = group.getByTestId("scroller-opened");
    const dragging = group.getByTestId("scroller-dragging");
    const left = () => scrollOf(strip, "scrollLeft");

    await expect.poll(() => next.isEnabled()).toBe(true);
    expect(await back.isEnabled()).toBe(false);
    await caption(browser, name, "Before: at the start. Back is disabled, and Next is not.");
    await next.click();
    await expect.poll(left).toBe(200);
    await expect.poll(() => back.isEnabled()).toBe(true);
    await caption(browser, name, "After Next: the strip moved by 200 px, and Back is enabled.");

    const from = await middleOf(strip);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x - 60, from.y, { steps: 6 });
    await expect.poll(() => dragging.textContent()).toBe("true");
    await caption(browser, name, "While the mouse drags: Dragging is true.");
    await page.mouse.move(from.x - 120, from.y, { steps: 6 });
    await page.mouse.up();
    expect(await left()).toBe(320);
    await expect.poll(() => dragging.textContent()).toBe("false");
    expect(await opened.textContent()).toBe("none");
    await caption(browser, name, "After a drag of 120 px: the strip followed. No card opened.");
    await page.mouse.click(from.x, from.y);
    await expect.poll(() => opened.textContent()).not.toBe("none");
    await caption(browser, name, "After a plain click: the card opened.");

    await group.getByLabel("draggable", { exact: true }).uncheck();
    const stays = await left();
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x - 100, from.y, { steps: 5 });
    await page.mouse.up();
    expect(await left()).toBe(stays);
    await caption(browser, name, "Without draggable: the same drag moves nothing.");

    const change = group.getByRole("button", { name: "Show 2 or 12 cards", exact: true });
    await change.click();
    await expect.poll(() => next.isEnabled()).toBe(false);
    await caption(browser, name, "With 2 cards: all of them fit, so both buttons are disabled.");
    await change.click();
    await expect.poll(() => next.isEnabled()).toBe(true);
    await group.getByLabel("right to left", { exact: true }).check();
    await strip.evaluate((element) => element.scrollTo({ left: 0, behavior: "instant" }));
    await expect.poll(() => back.isEnabled()).toBe(false);
    await next.click();
    await expect.poll(left).toBe(-200);
    await caption(browser, name, "Right to left: Next scrolls to the left.");
  });

  test("createScroller drags a strip by a link that the browser does not drag, goes on outside the strip, and gives way to the browser at a link that it drags", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const name = "createScroller";
    await focusOn(browser, sectionId, name);
    const group = await only(page, name);
    const strip = group.getByTestId("scroller-strip");
    const dragging = group.getByTestId("scroller-dragging");
    const left = () => scrollOf(strip, "scrollLeft");
    await expect
      .poll(() => group.getByRole("button", { name: "Next", exact: true }).isEnabled())
      .toBe(true);
    await strip.evaluate((element) => {
      const link = document.createElement("a");
      link.href = "#followed";
      link.textContent = "a card that is a link";
      link.draggable = false;
      Object.assign(link.style, { flex: "none", width: "300px", height: "72px" });
      element.prepend(link);
    });

    const link = await middleOf(strip.getByRole("link"));
    await page.mouse.move(link.x, link.y);
    await page.mouse.down();
    await page.mouse.move(link.x - 120, link.y, { steps: 12 });
    await page.mouse.up();
    await expect.poll(() => dragging.textContent()).toBe("false");
    await page.mouse.move(link.x - 40, link.y, { steps: 4 });
    expect(await left()).toBe(120);
    expect(new URL(page.url()).hash).not.toBe("#followed");
    await caption(
      browser,
      name,
      "A strip of links: the drag moved it by 120 px and followed none.",
    );

    const box = await strip.boundingBox();
    if (box === null) throw new Error("the strip is not on the page");
    await page.mouse.move(link.x, link.y);
    await page.mouse.down();
    await page.mouse.move(link.x - 20, link.y, { steps: 4 });
    const below = box.y + box.height + 30;
    await page.mouse.move(link.x - 20, below, { steps: 4 });
    await page.mouse.move(link.x - 80, below, { steps: 6 });
    expect(await dragging.textContent()).toBe("true");
    expect(await left()).toBe(200);
    await caption(browser, name, "With the mouse below the strip: the drag goes on.");
    await page.mouse.up();
    await expect.poll(() => dragging.textContent()).toBe("false");
    await strip.getByRole("button", { name: "Card 1", exact: true }).press("Enter");
    await expect.poll(() => group.getByTestId("scroller-opened").textContent()).toBe("Card 1");
    await caption(browser, name, "After a drag let go of outside: the first Enter opens the card.");

    await strip.evaluate((element) => {
      element.scrollTo({ left: 0, behavior: "instant" });
      element.querySelector("a")?.removeAttribute("draggable");
    });
    await page.mouse.move(link.x, link.y);
    await page.mouse.down();
    await page.mouse.move(link.x - 120, link.y, { steps: 12 });
    await expect.poll(() => dragging.textContent()).toBe("false");
    const givenUpAt = await left();
    await page.mouse.move(link.x - 160, link.y, { steps: 4 });
    expect(await left()).toBe(givenUpAt);
    expect(givenUpAt).toBeLessThan(120);
    await page.mouse.up();
    await caption(browser, name, "A link the browser can drag: its own drag wins.");
  });

  test("createScrollIntoView scrolls to a row at each edge, and stops for a wheel only while cancelable", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const name = "createScrollIntoView";
    await focusOn(browser, sectionId, name);
    const group = await only(page, name);
    const rows = group.getByRole("region", { name: "Rows", exact: true });
    const scrolling = group.getByTestId("scroll-into-view-scrolling");
    const ended = group.getByTestId("scroll-into-view-ended");
    const top = () => scrollOf(rows, "scrollTop");
    const go = (edge: string) =>
      group.getByRole("button", { name: `Row 30 at the ${edge}`, exact: true }).click();

    await caption(browser, name, "Before: row 1 is at the top. Row 30 is out of view.");
    for (const [edge, at] of [
      ["end", rowThirty - areaHeight + rowHeight],
      ["center", rowThirty - (areaHeight - rowHeight) / 2],
      ["start", rowThirty],
    ] as const) {
      await go(edge);
      await expect.poll(() => scrolling.textContent()).toBe("true");
      await expect.poll(() => scrolling.textContent()).toBe("false");
      expect(Math.abs((await top()) - at)).toBeLessThan(3);
      expect(await ended.textContent()).toBe("it reached the row");
      await caption(browser, name, `After one second: row 30 is at the ${edge}.`);
    }

    const over = await middleOf(rows);
    await rows.evaluate((element) => element.scrollTo({ top: 0, behavior: "instant" }));
    await page.mouse.move(over.x, over.y);
    await go("start");
    await page.mouse.move(over.x, over.y);
    await page.mouse.wheel(0, 1);
    await expect.poll(() => ended.textContent()).toBe("the user stopped it");
    expect(await scrolling.textContent()).toBe("false");
    expect(await top()).toBeLessThan(rowThirty - 3);
    await caption(browser, name, "A wheel on the way: the scroll stopped before row 30.");

    await group.getByLabel("cancelable", { exact: true }).uncheck();
    await go("start");
    await page.mouse.move(over.x, over.y);
    await page.mouse.wheel(0, 1);
    await expect.poll(() => ended.textContent()).toBe("it reached the row");
    await caption(browser, name, "Without cancelable: the same wheel stops nothing.");
  });

  test("createScrollSpy marks the part the page is scrolled to, and lists a new part once it reads again", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const name = "createScrollSpy";
    await focusOn(browser, sectionId, name);
    const group = await only(page, name);
    const list = group.getByRole("navigation", { name: "Parts", exact: true });
    const current = () => list.locator("[aria-current=location]").textContent();
    const part = (title: string) => group.getByRole("heading", { name: title, exact: true });
    const bring = (title: string) =>
      part(title).evaluate((element) => {
        window.scrollBy({
          top: element.getBoundingClientRect().top - 200,
          behavior: "instant",
        });
      });

    await bring("Prepare");
    await expect.poll(current).toContain("Prepare");
    await caption(browser, name, "At the first part: Prepare is marked in the list.");
    await bring("Cook");
    await expect.poll(current).toContain("Cook");
    await caption(browser, name, "After scrolling to the second part: Cook is marked.");
    await bring("Serve");
    await expect.poll(current).toContain("Serve");
    await caption(browser, name, "After scrolling to the third part: Serve is marked.");

    await group.getByRole("button", { name: "Add a part", exact: true }).click();
    const store = list.getByRole("button", { name: "Store", exact: true });
    await part("Store").waitFor();
    expect(await store.count()).toBe(0);
    await caption(browser, name, "A part named Store is on the page, but not in the list yet.");
    await group.getByRole("button", { name: "Read the parts again", exact: true }).click();
    await store.waitFor();
    await store.click();
    await expect.poll(current).toContain("Store");
    await caption(browser, name, "After reading again: Store is in the list, and it is marked.");
  });

  test("createScrollSpy marks the last part at the end of its scroll area, though the part never reaches the top", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const name = "createScrollSpy with scrollHost";
    await focusOn(browser, sectionId, name);
    const group = await only(page, name);
    const list = group.getByRole("navigation", { name: "Recipe", exact: true });
    const recipe = group.getByRole("region", { name: "The recipe", exact: true });
    const current = () => list.locator("[aria-current=location]").textContent();

    await expect.poll(current).toContain("Rice");
    await caption(browser, name, "Before: Rice is at the top, and it is marked.");
    await recipe.press("End");
    await expect.poll(current).toContain("Tea");
    await caption(browser, name, "At the end: Tea is marked, though Soup is nearer to the top.");
    await recipe.press("Home");
    await expect.poll(current).toContain("Rice");
    await caption(browser, name, "Back at the start: Rice is marked again.");
  });
});
