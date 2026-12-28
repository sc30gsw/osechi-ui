import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/ScrollAreaSearchSection.tsx"));

const component = "ScrollArea.Autosize";

describe("a searched ScrollArea in a freshly hydrated page", () => {
  test("the arrow keys keep the active option in view, and a search makes the area smaller", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "scroll-area-search", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "scroll-area-search");
    const search = section.getByRole("combobox", { name: "Search groceries", exact: true });
    const list = section.getByRole("listbox", { name: "Groceries", exact: true });
    const active = section.getByRole("option", { selected: true });
    const chosen = section.getByRole("status", { name: "Chosen grocery", exact: true });
    const height = async () => (await sizeOf(list)).height;
    const isInView = () =>
      active.evaluate((option) => {
        const own = option.getBoundingClientRect();
        const box = option.closest("[role=listbox]")?.getBoundingClientRect();
        return box !== undefined && own.top >= box.top - 1 && own.bottom <= box.bottom + 1;
      });

    await caption(browser, component, "Before a key: the list is at its start.");
    expect(await list.evaluate((root) => root.scrollTop)).toBe(0);
    await search.focus();
    for (let presses = 0; presses < 10; presses += 1) await page.keyboard.press("ArrowDown");
    await expect.poll(() => active.textContent()).toBe("Eggs");
    await expect.poll(isInView).toBe(true);
    expect(await list.evaluate((root) => root.scrollTop)).toBeGreaterThan(0);
    await caption(browser, component, "After ten presses on the down arrow: Eggs is in view.");

    expect(await height()).toBe(150);
    await search.fill("to");
    await expect.poll(height).toBeLessThan(150);
    await caption(browser, component, 'After a search for "to": the area is as high as its two.');
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await expect.poll(() => chosen.textContent()).toBe("Potatoes");
    await caption(browser, component, "After Enter: Potatoes is chosen.");
    await section.getByRole("option", { name: "Tomatoes", exact: true }).click();
    await expect.poll(() => chosen.textContent()).toBe("Tomatoes");
    await page.keyboard.press("ArrowUp");
    await expect.poll(() => active.textContent()).toBe("Potatoes");
    await caption(browser, component, "After a click on Tomatoes, the up arrow still moves.");
  });
});
