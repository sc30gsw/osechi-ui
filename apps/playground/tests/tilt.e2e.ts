import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Tilt";
const test = base.extend(showsOnly("../src/sections/TiltSection.tsx"));

describe("a card that turns towards the pointer", () => {
  test("turns, lies flat again, and follows its settings", async ({ browser, hydrated }) => {
    await focusOn(browser, "tilt", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "tilt");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const card = section.locator('[class*="Tilt-root"]');
    const x = () => card.evaluate((read) => getComputedStyle(read).getPropertyValue("--tilt-x"));
    const furthest = () =>
      card.evaluate((read) => getComputedStyle(read).getPropertyValue("--tilt-max-rotate"));
    const pointAt = async (across: number) => {
      const box = await card.boundingBox();
      if (box === null) throw new Error("the card is not drawn");
      await page.mouse.move(box.x + box.width * across, box.y + box.height / 2, { steps: 12 });
    };

    await caption(browser, component, "Before: the card lies flat.");
    expect(Number(await x())).toBe(0);

    await pointAt(0.95);
    await caption(browser, component, "The pointer at the right edge: after. The card turns.");
    await expect.poll(async () => Number(await x())).toBeGreaterThan(0.8);

    const glare = section.locator('[class*="Tilt-glare"]');
    await expect.poll(() => glare.count()).toBe(0);
    await press("Glare");
    await expect.poll(() => glare.count()).toBe(1);
    await caption(browser, component, "Glare: after (on). The pointer left, so it lies flat.");
    await expect.poll(async () => Number(await x())).toBe(0);

    await pointAt(0.05);
    await caption(browser, component, "The pointer at the left edge: after. The light follows.");
    await expect.poll(async () => Number(await x())).toBeLessThan(-0.8);

    await press("Stays when left");
    await pointAt(0.95);
    await expect.poll(async () => Number(await x())).toBeGreaterThan(0.8);
    expect(Number(await furthest())).toBe(15);
    await press("Turns further");
    await expect.poll(async () => Number(await furthest())).toBe(30);
    await caption(browser, component, "Stays when left: after (on). It stays turned.");
    await expect.poll(async () => Number(await x())).toBeGreaterThan(0.8);

    await press("Follows from afar");
    await page.mouse.move(1, 300, { steps: 12 });
    await expect.poll(async () => Number(await x())).toBeLessThan(-0.8);
  });
});
