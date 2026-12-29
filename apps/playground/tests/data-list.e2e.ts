import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "DataList";
const test = base.extend(showsOnly("../src/sections/DataListSection.tsx"));

describe("the details of an order", () => {
  test("follows each setting of the list", async ({ browser, hydrated }) => {
    await focusOn(browser, "data-list", component);
    const section = inSection(playwrightPage(hydrated), "data-list");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const list = section.locator("dl");
    const label = section.getByRole("term").first();
    const second = section.locator("dl > div").nth(1);
    const styleOf = (element: typeof list, property: string) =>
      element.evaluate((read, name) => getComputedStyle(read).getPropertyValue(name), property);

    await caption(browser, component, "Before: each label stands beside its value.");
    expect(await section.getByRole("term").allTextContents()).toEqual([
      "Status",
      "Order",
      "Address",
    ]);
    expect(await styleOf(label, "width")).toBe("120px");

    await press("Narrow labels");
    await caption(browser, component, "Narrow labels: after (on). The values move nearer.");
    await expect.poll(() => styleOf(label, "width")).toBe("80px");

    await press("Lines");
    await caption(browser, component, "Lines: after (on). A line stands between two items.");
    await expect.poll(() => styleOf(second, "border-top-width")).toBe("1px");

    await press("More space");
    await caption(browser, component, "More space: after (on). The same space on both sides.");
    await expect.poll(() => styleOf(second, "padding-top")).toBe("32px");

    await press("Large");
    await caption(browser, component, "Large: after (on). The text grows.");
    await expect.poll(() => styleOf(list, "font-size")).toBe("18px");

    await press("Labels above");
    await caption(browser, component, "Labels above: after (on). Each label is above its value.");
    await expect.poll(() => styleOf(second, "flex-direction")).toBe("column");
  });
});
