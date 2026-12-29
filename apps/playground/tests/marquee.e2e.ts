import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Marquee";
const test = base.extend(showsOnly("../src/sections/MarqueeSection.tsx"));

describe("a row of teas that moves", () => {
  test("moves, stops and turns with its settings", async ({ browser, hydrated }) => {
    await focusOn(browser, "marquee", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "marquee");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const content = section.locator('[class*="Marquee-content"]');
    const styleOf = (property: string) =>
      content.evaluate((read, name) => getComputedStyle(read).getPropertyValue(name), property);
    const place = () => content.evaluate((read) => read.getBoundingClientRect().x);

    await caption(browser, component, "Before: the teas move to the left without an end.");
    const start = await place();
    await expect.poll(place).not.toBe(start);

    await press("Paused");
    await caption(browser, component, "Paused: after (on). They stand still.");
    await expect.poll(() => styleOf("animation-play-state")).toBe("paused");
    const still = await place();
    await page.waitForTimeout(300);
    expect(await place()).toBe(still);
    await press("Paused");
    await expect.poll(() => styleOf("animation-play-state")).toBe("running");

    await press("Reversed");
    await caption(browser, component, "Reversed: after (on). They move to the right.");
    await expect.poll(() => styleOf("animation-direction")).toBe("reverse");
    await press("Reversed");
    await expect.poll(() => styleOf("animation-direction")).toBe("normal");

    await press("Without fades");
    await caption(browser, component, "Without fades: after (on). The edges are sharp.");
    await expect
      .poll(() =>
        section
          .locator('[class*="Marquee-root"]')
          .evaluate((root) => getComputedStyle(root, "::before").content),
      )
      .toBe("none");

    await press("Up and down");
    await caption(browser, component, "Up and down: after (on). They move up.");
    await expect.poll(() => styleOf("flex-direction")).toBe("column");

    const first = section.getByRole("button", { name: "Order", exact: true });
    await first.focus();
    await caption(browser, component, "The focus is in it: after. It waits for the press.");
    await expect.poll(() => styleOf("animation-play-state")).toBe("paused");
  });
});
