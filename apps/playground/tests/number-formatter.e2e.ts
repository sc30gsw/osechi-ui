import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "NumberFormatter";
const test = base.extend(showsOnly("../src/sections/NumberFormatterSection.tsx"));

describe("sales in the way each market writes numbers", () => {
  test("change their groups, separators and signs as the user picks a market and the decimals", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "number-formatter", component);
    const section = inSection(playwrightPage(hydrated), "number-formatter");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const texts = () => section.locator("[data-sale]").allTextContents();

    await caption(browser, component, "Before: the United States. A comma after each 3 digits.");
    expect(await texts()).toEqual([
      "$12,345,678.5",
      "-$4,321.987",
      "$98,765,432,109,876,543,210.129",
    ]);

    await press("Germany");
    await caption(browser, component, "After: Germany. Dots between groups, a comma for decimals.");
    expect(await texts()).toEqual([
      "12.345.678,5 €",
      "-4.321,987 €",
      "98.765.432.109.876.543.210,129 €",
    ]);

    await press("India");
    await caption(browser, component, "After: India. Groups of 3 and then 2 digits.");
    expect((await texts())[0]).toBe("₹1,23,45,678.5");

    await press("Japan");
    await caption(browser, component, "After: Japan. Groups of 4 digits.");
    expect((await texts())[0]).toBe("1234,5678.5 yen");

    await press("United States");
    await press("Two decimals at most");
    await caption(browser, component, "After: two decimals at most. The long ones are rounded.");
    expect(await texts()).toEqual([
      "$12,345,678.5",
      "-$4,321.99",
      "$98,765,432,109,876,543,210.13",
    ]);

    await press("Always all decimals");
    await caption(browser, component, "After: always all decimals. A zero fills the first line.");
    expect((await texts())[0]).toBe("$12,345,678.50");

    await press("Hide the minus sign");
    await caption(browser, component, "After: the minus sign of the refunds is gone.");
    expect((await texts())[1]).toBe("$4,321.99");

    for (const name of ["Hide the minus sign", "Always all decimals", "Two decimals at most"]) {
      await press(name);
    }
    await caption(browser, component, "Every setting off again: the first texts are back.");
    expect((await texts())[1]).toBe("-$4,321.987");
  });
});
