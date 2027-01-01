import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Typography";
const test = base.extend(showsOnly("../src/sections/TypographySection.tsx"));

describe("an article written as HTML", () => {
  test("opens its details, and loses its look when unstyled", async ({ browser, hydrated }) => {
    await focusOn(browser, "typography", component);
    const section = inSection(playwrightPage(hydrated), "typography");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const press = (name: string) => button(name).click();
    const summary = section.locator("summary");
    const styleOf = (element: typeof summary, property: string) =>
      element.evaluate((read, name) => getComputedStyle(read).getPropertyValue(name), property);
    const table = section.locator("table");
    const showTheEnd = () =>
      button("Unstyled").evaluate((pressed) => pressed.scrollIntoView({ block: "end" }));

    expect(await styleOf(table, "border-collapse")).toBe("collapse");
    expect(await summary.evaluate((row) => row.getBoundingClientRect().height)).toBeGreaterThan(44);

    const details = { image: "open-the-details", parts: [section.locator("details")] };
    await showTheEnd();
    await caption(browser, component, "押す前：説明は閉じている。", details);
    await summary.click();
    await expect
      .poll(() => section.getByText("Rinse it with hot water only.", { exact: true }).isVisible())
      .toBe(true);
    await showTheEnd();
    await caption(browser, component, "押した後：行の下に説明が開いた。", details);

    await summary.click();
    await expect
      .poll(() => section.getByText("Rinse it with hot water only.", { exact: true }).isVisible())
      .toBe(false);
    const look = {
      image: "unstyled",
      parts: [section.locator('[class*="Typography-root"]'), button("Unstyled")],
    };
    await showTheEnd();
    await caption(browser, component, "押す前：見出しや表に、部品と同じ見た目が付いている。", look);
    await press("Unstyled");
    await expect.poll(() => styleOf(table, "border-collapse")).toBe("separate");
    await showTheEnd();
    await caption(browser, component, "押した後：ブラウザのままの見た目に戻った。", look);
  });
});
