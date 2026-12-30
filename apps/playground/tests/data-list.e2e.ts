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
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const press = (name: string) => button(name).click();
    const list = section.locator("dl");
    const label = section.getByRole("term").first();
    const second = section.locator("dl > div").nth(1);
    const styleOf = (element: typeof list, property: string) =>
      element.evaluate((read, name) => getComputedStyle(read).getPropertyValue(name), property);

    expect(await section.getByRole("term").allTextContents()).toEqual([
      "Status",
      "Order",
      "Address",
    ]);
    expect(await styleOf(label, "width")).toBe("120px");

    const narrow = { image: "narrow-labels", parts: [list, button("Narrow labels")] };
    await caption(browser, component, "押す前：値は名前から離れている。", narrow);
    await press("Narrow labels");
    await expect.poll(() => styleOf(label, "width")).toBe("80px");
    await caption(browser, component, "押した後：値が名前の近くへ寄った。", narrow);

    const lines = { image: "lines", parts: [list, button("Lines")] };
    await caption(browser, component, "押す前：項目の間に線はない。", lines);
    await press("Lines");
    await expect.poll(() => styleOf(second, "border-top-width")).toBe("1px");
    await caption(browser, component, "押した後：項目の間に線が出た。", lines);

    const space = { image: "more-space", parts: [list, button("More space")] };
    await caption(browser, component, "押す前：線の両側の余白は狭い。", space);
    await press("More space");
    await expect.poll(() => styleOf(second, "padding-top")).toBe("32px");
    expect(await styleOf(second, "margin-top")).toBe("32px");
    await caption(browser, component, "押した後：線の両側の余白が、同じだけ広がった。", space);

    const large = { image: "large", parts: [list, button("Large")] };
    await caption(browser, component, "押す前：文字は小さい。", large);
    await press("Large");
    await expect.poll(() => styleOf(list, "font-size")).toBe("18px");
    await caption(browser, component, "押した後：文字が大きくなった。", large);

    const above = { image: "labels-above", parts: [list, button("Labels above")] };
    await caption(browser, component, "押す前：名前は値の左にある。", above);
    await press("Labels above");
    await expect.poll(() => styleOf(second, "flex-direction")).toBe("column");
    await caption(browser, component, "押した後：名前が値の上に来た。", above);
  });
});
