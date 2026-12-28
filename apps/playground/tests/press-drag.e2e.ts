import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/PressDragSection.tsx"));

const sectionId = "press-drag";
const notesWidth = 242;

async function pressed(page: Page, target: Locator): Promise<{ x: number; y: number }> {
  const box = await target.boundingBox();
  if (box === null) throw new Error("the target is not on the page.");
  const at = { x: Math.round(box.x + 10), y: Math.round(box.y + 10) };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  return at;
}

async function draggedBy(page: Page, target: Locator, x: number, y: number): Promise<void> {
  const from = await pressed(page, target);
  await page.mouse.move(from.x + x, from.y + y, { steps: 8 });
}

function leftOf(target: Locator): Promise<number | undefined> {
  return target.boundingBox().then((box) => box?.x);
}

function roomOf(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.clientWidth);
}

describe("press and drag on a freshly hydrated page", () => {
  test("createLongPress opens the options for a held press, and not for a short one or one that moves with cancelOnMove", async ({
    browser,
    hydrated,
  }) => {
    const name = "createLongPress";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const file = section.getByText("Hold report.pdf for its options", { exact: true });
    const said = section.getByTestId("press-drag-press");
    const options = section.getByTestId("press-drag-options");

    await caption(browser, name, "Before: nothing is pressed, and the options are closed.");
    await pressed(page, file);
    await page.mouse.up();
    await expect.poll(() => said.textContent()).toBe("Cancelled before the threshold");
    expect(await options.count()).toBe(0);
    await caption(browser, name, "After a short press: cancelled, and the options stay closed.");
    await section.getByLabel("cancelOnMove", { exact: true }).check();
    await draggedBy(page, file, 40, 0);
    await expect.poll(() => said.textContent()).toBe("Cancelled before the threshold");
    await page.mouse.up();
    expect(await options.count()).toBe(0);
    await caption(browser, name, "With cancelOnMove, after a press that moves: cancelled too.");
    await pressed(page, file);
    await expect.poll(() => said.textContent()).toBe("Held: the options are open");
    expect(await options.count()).toBe(1);
    await caption(browser, name, "After a press held for 400 ms: the options are open.");
    await page.mouse.up();
    await expect.poll(() => said.textContent()).toBe("Released after a long press");
    await caption(browser, name, "After the release: onFinish is called.");
  });

  test("createDrag moves the card with the pointer, along one axis with axis x, and tells a tap from a drag", async ({
    browser,
    hydrated,
  }) => {
    const name = "createDrag";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const card = section.getByRole("button", {
      name: "Drag this card, or use the arrow keys",
      exact: true,
    });
    const moved = section.getByTestId("press-drag-moved");
    const taps = section.getByTestId("press-drag-taps");

    await caption(browser, name, "Before: the card rests where the page put it.");
    await draggedBy(page, card, 120, 40);
    await expect.poll(() => moved.textContent()).toBe("120, 40");
    await caption(browser, name, "During a drag: the card follows the pointer, 120 and 40 pixels.");
    await page.mouse.up();
    await section.getByRole("combobox").selectOption("x");
    await draggedBy(page, card, -60, 50);
    await page.mouse.up();
    await expect.poll(() => moved.textContent()).toBe("60, 40");
    await caption(
      browser,
      name,
      "After a drag with axis x: 60 to the left, and no change of height.",
    );
    await card.click();
    await expect.poll(() => taps.textContent()).toBe("1");
    expect(await moved.textContent()).toBe("60, 40");
    await caption(browser, name, "After a click: one tap, and the card stays where it is.");
    await card.press("ArrowRight");
    await expect.poll(() => moved.textContent()).toBe("76, 40");
    await caption(browser, name, "After the right arrow key: the card moves with no drag at all.");
  });

  test("createFloatingWindow moves by its bar alone, stays inside the viewport while constrained, and moves from code", async ({
    browser,
    hydrated,
  }) => {
    const name = "createFloatingWindow";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const place = section.getByTestId("press-drag-place");
    const notes = section.getByRole("region", { name: "Pinned notes", exact: true });
    const bar = notes.locator("[data-handle]");
    const text = notes.getByText(/^Drag the bar above, not this text\./);
    const atRightEdge = (await roomOf(page)) - notesWidth;

    await section.getByRole("button", { name: "Show or hide the notes", exact: true }).click();
    await expect.poll(() => leftOf(notes)).toBe(atRightEdge - 40);
    await caption(
      browser,
      name,
      "Before: opened at initialPosition, 40 from the right and bottom.",
    );
    const start = await place.textContent();
    await draggedBy(page, text, -100, 0);
    await page.mouse.up();
    expect(await place.textContent()).toBe(start);
    await draggedBy(page, bar, -100, -60);
    await expect.poll(() => leftOf(notes)).toBe(atRightEdge - 140);
    await page.mouse.up();
    await caption(
      browser,
      name,
      "After a drag by its bar: 100 to the left. Its text does not drag it.",
    );
    await draggedBy(page, bar, 230, 0);
    await page.mouse.up();
    await expect.poll(() => leftOf(notes)).toBe(atRightEdge - 16);
    await caption(browser, name, "After a drag past the right edge: it stops 16 pixels from it.");
    await section.getByLabel("constrainToViewport", { exact: true }).uncheck();
    await draggedBy(page, bar, 100, 0);
    await page.mouse.up();
    await expect.poll(() => leftOf(notes)).toBe(atRightEdge + 84);
    await caption(browser, name, "After a drag without constrainToViewport: it is partly outside.");
    await section.getByLabel("constrainToViewport", { exact: true }).check();
    await expect.poll(() => leftOf(notes)).toBe(atRightEdge - 16);
    await caption(browser, name, "After constrainToViewport is on again: it comes back inside.");
    await notes.getByRole("button", { name: "Move left", exact: true }).click();
    await expect.poll(() => leftOf(notes)).toBe(16);
    await caption(browser, name, "After a press on Move left: it moves with no drag at all.");
  });

  test("createFloatingWindow moves by the arrow keys while it has the focus, and comes back inside as the browser's window shrinks", async ({
    browser,
    hydrated,
  }) => {
    const name = "createFloatingWindow";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const notes = section.getByRole("region", { name: "Pinned notes", exact: true });

    await section.getByRole("button", { name: "Show or hide the notes", exact: true }).click();
    const opened = (await roomOf(page)) - notesWidth - 40;
    await expect.poll(() => leftOf(notes)).toBe(opened);
    await caption(browser, name, "Before: 40 from the right edge.");
    await notes.press("ArrowLeft");
    await expect.poll(() => leftOf(notes)).toBe(opened - 10);
    await caption(browser, name, "After the left arrow key: 10 to the left.");
    await notes.press("Shift+ArrowRight");
    await expect.poll(() => leftOf(notes)).toBe(opened + 24);
    await caption(browser, name, "After Shift and the right arrow key: it stops 16 from the edge.");
    await notes.getByRole("button", { name: "Move left", exact: true }).press("ArrowRight");
    expect(await leftOf(notes)).toBe(opened + 24);
    await caption(browser, name, "An arrow key on a button inside the notes does not move them.");
    const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
    await page.setViewportSize({ width: width - 300, height });
    const narrower = await roomOf(page);
    await expect.poll(() => leftOf(notes)).toBe(narrower - notesWidth - 16);
    await caption(browser, name, "After the browser's window shrinks: the notes are inside again.");
  });
});
