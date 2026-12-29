import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Stat";
const test = base.extend(showsOnly("../src/sections/StatSection.tsx"));

describe("numbers of a shop", () => {
  test("follows the orders, the settings and the end of a sale", async ({ browser, hydrated }) => {
    await focusOn(browser, "stat", component);
    const section = inSection(playwrightPage(hydrated), "stat");
    const orders = section.locator(".osechi-Stat-root").first();
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const number = () => orders.getByRole("img").getAttribute("aria-label");
    const diff = orders.locator(".osechi-Stat-diff");
    const sentiment = () => diff.getAttribute("data-sentiment");
    const countdown = section.locator(".osechi-StatCountdown-value");
    const ended = () =>
      section.getByRole("status", { name: "Sales that ended", exact: true }).textContent();

    await caption(browser, component, "Before: 985 orders, and no change.");
    expect(await number()).toBe("985");
    expect(await diff.textContent()).toBe("0% no change");
    expect(await sentiment()).toBe("neutral");

    await press("25 more orders");
    await caption(
      browser,
      component,
      "After 25 more orders: the number rolls, the change is green.",
    );
    await expect.poll(number).toBe("1,010");
    expect(await diff.textContent()).toBe("+2.5% increase");
    expect(await sentiment()).toBe("positive");

    await press("50 orders fewer");
    await caption(browser, component, "After 50 orders fewer: the change is red and points down.");
    await expect.poll(number).toBe("960");
    expect(await sentiment()).toBe("negative");

    await press("Less is better");
    await caption(browser, component, "Less is better: after (on). The same change is green.");
    await expect.poll(sentiment).toBe("positive");

    await caption(browser, component, "Loading: before (off).");
    await press("Loading");
    await caption(browser, component, "Loading: after (on). A placeholder covers the number.");
    await expect.poll(() => orders.getAttribute("aria-busy")).toBe("true");
    expect(await diff.count()).toBe(0);
    await press("Loading");
    await expect.poll(number).toBe("960");

    await caption(browser, component, "Large: before (off).");
    await press("Large");
    await caption(browser, component, "Large: after (on). The texts and the icons grow.");
    await expect
      .poll(() => countdown.evaluate((value) => getComputedStyle(value).fontSize))
      .toBe("44px");

    expect(await countdown.textContent()).toBe("in00:00min");
    expect(await ended()).toBe("0");
    await press("Start a sale of 3 seconds");
    await caption(browser, component, "The sale of 3 seconds counts down, and ends once.");
    await expect.poll(ended).toBe("1");
    expect(await countdown.textContent()).toBe("in00:00min");
    expect(
      Number(
        await section.getByRole("status", { name: "Ticks of the sale", exact: true }).textContent(),
      ),
    ).toBeGreaterThan(1);
  });
});
