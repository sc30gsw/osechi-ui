import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/MoveSection.tsx"));

const sectionId = "move";
const transparent = "rgba(0, 0, 0, 0)";

type Place = (x: number, y: number) => { x: number; y: number };

async function shownAlone(hydrated: Browser, group: string) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, sectionId);
  await section.getByRole("group").evaluateAll((groups, kept) => {
    for (const each of groups) {
      if (each instanceof HTMLElement && each.getAttribute("aria-label") !== kept) {
        each.style.display = "none";
      }
    }
  }, group);
  return { page, section };
}

async function placesIn(element: Locator): Promise<Place> {
  await element.scrollIntoViewIfNeeded();
  const box = await element.boundingBox();
  if (box === null) throw new Error("the element is not on the page");
  return (x, y) => ({ x: box.x + x * box.width, y: box.y + y * box.height });
}

const backgroundOf = (element: Locator) =>
  element.evaluate((node) => getComputedStyle(node).backgroundColor);

async function moveTo(page: Page, { x, y }: { x: number; y: number }): Promise<void> {
  await page.mouse.move(x, y, { steps: 12 });
}

describe("the move and mouse hooks on a freshly hydrated page", () => {
  test("createMove follows a drag out of its pad, ends it at the release, counts from the right with rtl, and ends a drag whose pad goes away", async ({
    browser,
    hydrated,
  }) => {
    const name = "createMove";
    await focusOn(browser, sectionId, name);
    const { page, section } = await shownAlone(hydrated, name);
    const pad = section.getByTestId("move-pad");
    const position = section.getByTestId("move-position");
    const drag = section.getByTestId("move-drag");
    const at = await placesIn(pad);
    const shows = (values: string, state: string) =>
      expect
        .poll(async () => [await position.textContent(), await drag.textContent()])
        .toEqual([values, state]);

    await shows("20, 60", "off, started 0, ended 0");
    expect(await backgroundOf(pad.locator(".move-thumb"))).not.toBe(transparent);
    await caption(browser, name, "Before: no drag. The position is 20, 60.");
    await moveTo(page, at(0.25, 0.5));
    await page.mouse.down();
    await shows("25, 50", "on, started 1, ended 0");
    await caption(browser, name, "After a press at 25, 50: the drag is on and the dot is there.");
    await moveTo(page, at(0.75, 0.25));
    await shows("75, 25", "on, started 1, ended 0");
    await moveTo(page, at(1.2, 0.25));
    await shows("100, 25", "on, started 1, ended 0");
    await caption(browser, name, "After a move past the right edge: x stays at 100, still on.");
    await page.mouse.up();
    await moveTo(page, at(0.5, 0.5));
    await shows("100, 25", "off, started 1, ended 1");
    await caption(browser, name, "After the release: the drag is off, and a move changes nothing.");

    await section.getByLabel("rtl", { exact: true }).check();
    await moveTo(page, at(0.25, 0.5));
    await page.mouse.down();
    await page.mouse.up();
    await shows("75, 50", "off, started 2, ended 2");
    await caption(browser, name, "With rtl: the same place, 25 from the left, is x 75.");
    await section.getByRole("button", { name: "Add 25 to x", exact: true }).click();
    await section.getByRole("button", { name: "Add 25 to x", exact: true }).click();
    await shows("100, 50", "off, started 2, ended 2");
    await caption(browser, name, "After Add 25 twice: clampMovePosition keeps x at 100.");

    await section
      .getByRole("group", { name, exact: true })
      .getByLabel("refuse presses", { exact: true })
      .check();
    await moveTo(page, at(0.25, 0.75));
    await page.mouse.down();
    await moveTo(page, at(0.5, 0.75));
    await page.mouse.up();
    await shows("100, 50", "off, started 2, ended 2");
    await caption(
      browser,
      name,
      "Presses refused: shouldStart returns false, so a drag changes nothing.",
    );
    await section
      .getByRole("group", { name, exact: true })
      .getByLabel("refuse presses", { exact: true })
      .uncheck();

    await moveTo(page, at(0.5, 0.5));
    await page.mouse.down();
    await shows("50, 50", "on, started 3, ended 2");
    await section.getByRole("button", { name: "Show or remove the pad", exact: true }).focus();
    await page.keyboard.press("Enter");
    await shows("50, 50", "off, started 3, ended 3");
    await caption(browser, name, "After the pad goes away during a drag: the drag has ended.");
    await page.mouse.up();
    await shows("50, 50", "off, started 3, ended 3");
  });

  test("createRadialMove turns the dial to the pointer in steps, keeps the value of the release and of the keyboard, and keeps nothing for a dial that goes away during a drag", async ({
    browser,
    hydrated,
  }) => {
    const name = "createRadialMove";
    await focusOn(browser, sectionId, name);
    const { page, section } = await shownAlone(hydrated, name);
    const dial = section.getByRole("slider", { name: "Angle", exact: true });
    const angle = section.getByTestId("radial-angle");
    const saved = section.getByTestId("radial-saved");
    const at = await placesIn(dial);
    const shows = (now: string, kept: string) =>
      expect
        .poll(async () => [await angle.textContent(), await saved.textContent()])
        .toEqual([now, kept]);

    await shows("0", "0");
    await caption(browser, name, "Before: the dial is at 0, and 0 is kept.");
    await moveTo(page, at(0.5, 0.1));
    await page.mouse.down();
    await moveTo(page, at(0.95, 0.5));
    await shows("90", "0");
    await caption(browser, name, "During a drag to the right: the dial is at 90, and 0 is kept.");
    await moveTo(page, at(0.5, 0.95));
    await page.mouse.up();
    await shows("180", "180");
    await caption(browser, name, "After the release at the bottom: 180 is kept.");
    await expect.poll(() => dial.evaluate((node) => node === document.activeElement)).toBe(true);
    await page.keyboard.press("ArrowRight");
    await shows("195", "195");
    await caption(browser, name, "After the right arrow key: one step of 15 more, 195.");
    await section.getByLabel("step 15", { exact: true }).uncheck();
    await dial.focus();
    await page.keyboard.press("ArrowRight");
    await shows("196", "196");
    await caption(browser, name, "With step 1: the right arrow key gives 196.");

    await section
      .getByRole("group", { name, exact: true })
      .getByLabel("refuse presses", { exact: true })
      .check();
    await moveTo(page, at(0.95, 0.5));
    await page.mouse.down();
    await page.mouse.up();
    await shows("196", "196");
    await caption(
      browser,
      name,
      "Presses refused: shouldStart returns false, so a press changes nothing.",
    );
    await section
      .getByRole("group", { name, exact: true })
      .getByLabel("refuse presses", { exact: true })
      .uncheck();

    await section.getByLabel("step 15", { exact: true }).check();
    await moveTo(page, at(0.95, 0.5));
    await page.mouse.down();
    await shows("90", "196");
    await caption(
      browser,
      name,
      "With step 15 again, during a drag: the dial is at 90, and 196 is still kept.",
    );
    await section.getByRole("button", { name: "Show or remove the dial", exact: true }).focus();
    await page.keyboard.press("Enter");
    await section.getByText("The dial is gone.", { exact: true }).waitFor();
    await shows("90", "196");
    await caption(browser, name, "After the dial goes away during the drag: 196 is still kept.");
    await page.mouse.up();
    await shows("90", "196");
  });

  test("createMouse gives the place in its area and createMousePosition the place on the page, and resetOnExit clears the first", async ({
    browser,
    hydrated,
  }) => {
    const name = "createMouse and createMousePosition";
    await focusOn(browser, sectionId, name);
    const { page, section } = await shownAlone(hydrated, name);
    const inArea = section.getByTestId("mouse-in-area");
    const onPage = section.getByTestId("mouse-on-page");
    const reset = section.getByLabel("resetOnExit", { exact: true });
    const at = await placesIn(section.getByTestId("mouse-area"));
    const corner = at(0, 0);
    const inside = { x: Math.round(corner.x) + 100, y: Math.round(corner.y) + 40 };
    const away = { x: inside.x + 500, y: inside.y };

    await caption(browser, name, "Before: the mouse is not over the area. It shows 0, 0.");
    await expect.poll(() => inArea.textContent()).toBe("0, 0");
    await moveTo(page, inside);
    await expect.poll(() => onPage.textContent()).toBe(`${inside.x}, ${inside.y}`);
    await expect.poll(() => inArea.textContent()).toMatch(/^(99|100|101), (39|40|41)$/);
    await caption(browser, name, "After a move over the area: both places are shown.");
    await moveTo(page, away);
    await expect.poll(() => onPage.textContent()).toBe(`${away.x}, ${away.y}`);
    const last = await inArea.textContent();
    expect(last).not.toBe("0, 0");
    await caption(browser, name, `After leaving: the area keeps the last place in it, ${last}.`);
    await reset.check();
    await moveTo(page, inside);
    await expect.poll(() => inArea.textContent()).not.toBe("0, 0");
    await moveTo(page, away);
    await expect.poll(() => inArea.textContent()).toBe("0, 0");
    await caption(browser, name, "With resetOnExit: after leaving, the area shows 0, 0.");
  });

  test("createTilt tilts its card to the mouse, levels it when the mouse leaves, and follows the whole page with trackWindow", async ({
    browser,
    hydrated,
  }) => {
    const name = "createTilt";
    await focusOn(browser, sectionId, name);
    const { page, section } = await shownAlone(hydrated, name);
    const values = section.getByTestId("tilt-values");
    const trackWindow = section.getByLabel("trackWindow", { exact: true });
    const at = await placesIn(section.getByTestId("tilt-card"));

    await expect.poll(() => values.textContent()).toBe("0.00, 0.00");
    expect(await backgroundOf(section.locator(".move-card"))).not.toBe(transparent);
    await caption(browser, name, "Before: the card is level.");
    await moveTo(page, at(0.95, 0.1));
    await expect.poll(() => values.textContent()).toMatch(/^0\.(39|40|41), 0\.(44|45|46)$/);
    await caption(browser, name, "Mouse near the top right corner: the card tilts to it.");
    await moveTo(page, at(1.8, 0.1));
    await expect.poll(() => values.textContent()).toBe("0.00, 0.00");
    await caption(browser, name, "After the mouse leaves: the card is level again.");
    await trackWindow.check();
    await moveTo(page, at(1.5, 0.5));
    await expect.poll(() => values.textContent()).toMatch(/^-?0\.0[01], (0\.99|1\.0[01])$/);
    await caption(browser, name, "With trackWindow: the mouse outside the card tilts it too.");
    expect(await section.getByTestId("tilt-source").textContent()).toBe("mouse");
  });
});
