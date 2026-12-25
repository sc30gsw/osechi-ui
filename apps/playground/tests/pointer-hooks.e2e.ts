import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/PrimitivesSection.tsx"));

const away = { x: 600, y: 500 };
const below = "150vh";

async function show(page: Page, shown: readonly string[]): Promise<void> {
  await page.evaluate((selectors) => {
    const section = document.getElementById("primitives");
    if (section === null) throw new Error("the page has no primitives section");
    for (const child of section.children) {
      const kept = selectors.some((selector) => child.matches(selector));
      if (child instanceof HTMLElement && !kept) child.style.display = "none";
    }
  }, shown);
}

async function followsScroll(browser: Browser, page: Page, name: string): Promise<void> {
  await focusOn(browser, "primitives", name);
  const region = inSection(page, "primitives").locator(`[data-case-region="${name}"]`);
  const value = inSection(page, "primitives").locator(`[data-case-value="${name}"]`);
  await show(page, [`[data-case-region="${name}"]`, `[data-case-value="${name}"]`]);
  await value.evaluate((element) => {
    if (!(element instanceof HTMLElement)) return;
    element.style.cssText = "position: fixed; top: 40%; left: 16px; font-size: 32px";
  });
  await region.evaluate((element, top) => {
    if (element instanceof HTMLElement) element.style.marginTop = top;
  }, below);
  await expect.poll(() => value.textContent()).toBe("false");
  await caption(browser, name, "Before: the region is below the screen, and the value is false.");
  await region.scrollIntoViewIfNeeded();
  await expect.poll(() => value.textContent()).toBe("true");
  await caption(
    browser,
    name,
    "After scrolling to it: the region is in view, and the value is true.",
  );
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(() => value.textContent()).toBe("false");
  await caption(browser, name, "After scrolling back: the value is false again.");
}

describe("the pointer hooks on a freshly hydrated page", () => {
  test("createClickOutside counts a press outside its region, and neither a press inside nor one that crosses its edge", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const name = "createClickOutside";
    await focusOn(browser, "primitives", name);
    const section = inSection(page, "primitives");
    const region = section.getByText("A region that counts presses outside it", { exact: true });
    const count = section.getByText(/^Presses outside the region: \d+$/);
    await show(page, ["h2", ".region:not([data-case-region]):nth-of-type(1)", "p:nth-of-type(1)"]);
    const box = await region.boundingBox();
    if (box === null) throw new Error("the region is not on the page");
    const inside = { x: box.x + 20, y: box.y + box.height / 2 };
    const pressed = async (from: typeof away, to: typeof away) => {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y);
      await page.mouse.up();
    };

    await caption(browser, name, "Before: no press yet. The count is 0.");
    expect(await count.textContent()).toBe("Presses outside the region: 0");
    await pressed(inside, inside);
    await caption(browser, name, "After a press inside the region: the count stays 0.");
    expect(await count.textContent()).toBe("Presses outside the region: 0");
    await pressed(inside, away);
    await pressed(away, inside);
    await caption(browser, name, "After two drags across its edge, out and in: the count stays 0.");
    expect(await count.textContent()).toBe("Presses outside the region: 0");
    await pressed(away, away);
    await expect.poll(() => count.textContent()).toBe("Presses outside the region: 1");
    await caption(browser, name, "After a press outside the region: the count is 1.");
  });

  test("createClickOutside given focusin counts the keyboard leaving its region, and not a focus inside", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const name = 'createClickOutside with ["focusin"]';
    await focusOn(browser, "primitives", name);
    const section = inSection(page, "primitives");
    const inside = section.getByRole("button", { name: "Inside the region", exact: true });
    const after = section.getByRole("button", { name: "After the region", exact: true });
    const count = section.getByText(/^Times focus moved outside: \d+$/);
    await show(page, [
      "h2",
      ".region:not([data-case-region]):nth-of-type(3)",
      "[data-after-region]",
      "p:nth-of-type(3)",
    ]);

    await caption(browser, name, "Before: nothing has focus. The count is 0.");
    expect(await count.textContent()).toBe("Times focus moved outside: 0");
    await inside.focus();
    await caption(browser, name, "After focus lands inside the region: the count stays 0.");
    expect(await count.textContent()).toBe("Times focus moved outside: 0");
    await page.keyboard.press("Tab");
    await expect
      .poll(() => after.evaluate((button) => button === document.activeElement))
      .toBe(true);
    await expect.poll(() => count.textContent()).toBe("Times focus moved outside: 1");
    await caption(browser, name, "After Tab leaves the region: the count is 1.");
  });

  test("createHover is true while the pointer is over its region", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const name = "createHover";
    await focusOn(browser, "primitives", name);
    const value = inSection(page, "primitives").locator(`[data-case-value="${name}"]`);
    await show(page, [`[data-case-region="${name}"]`, `[data-case-value="${name}"]`]);
    await page.mouse.move(away.x, away.y);
    await expect.poll(() => value.textContent()).toBe("false");
    await caption(browser, name, "Before: the pointer is away, and the value is false.");
    await inSection(page, "primitives").locator(`[data-case-region="${name}"]`).hover();
    await expect.poll(() => value.textContent()).toBe("true");
    await caption(browser, name, "After the pointer enters the region: the value is true.");
    await page.mouse.move(away.x, away.y);
    await expect.poll(() => value.textContent()).toBe("false");
    await caption(browser, name, "After the pointer leaves: the value is false again.");
  });

  test("a region deleted with the pointer and focus on it is left by createHover, createFocusWithin and createClickOutside, and is heard again once it is back", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const name = "A region that is deleted";
    await focusOn(browser, "primitives", name);
    await show(page, ["[data-removable]"]);
    const removable = inSection(page, "primitives").locator("[data-removable]");
    const values = () => removable.locator("p").evaluateAll((all) => all.map((p) => p.textContent));
    const shows = (over: boolean, inside: boolean, left: number, presses: number) =>
      expect
        .poll(values)
        .toEqual([
          `Pointer over it: ${over}`,
          `Focus inside it: ${inside}`,
          `Times focus left it: ${left}`,
          `Presses outside it: ${presses}`,
        ]);
    const remove = removable.getByRole("button", { name: "Delete this region", exact: true });

    await page.mouse.move(away.x, away.y);
    await remove.focus();
    await remove.hover();
    await shows(true, true, 0, 0);
    await caption(
      browser,
      name,
      "Before: the pointer and focus are on Delete. Both values are true.",
    );
    await page.keyboard.press("Enter");
    await shows(false, false, 1, 0);
    await caption(
      browser,
      name,
      "After Enter deletes the region: both values are false, and onBlur ran once.",
    );
    await page.mouse.click(away.x, away.y);
    await shows(false, false, 1, 0);
    await caption(browser, name, "After a press on the page: no press outside is counted.");
    await removable.getByRole("button", { name: "Bring the region back", exact: true }).click();
    await remove.hover();
    await shows(true, false, 1, 0);
    await page.mouse.click(away.x, away.y);
    await shows(false, false, 1, 1);
    await caption(
      browser,
      name,
      "The region is back: the pointer and a press outside count again.",
    );
  });

  for (const name of ["createInViewport", "createIntersection"]) {
    test(`${name} follows its region into view and out of it`, async ({ browser, hydrated }) => {
      await followsScroll(browser, playwrightPage(hydrated), name);
    });
  }
});
