import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Burger";
const test = base.extend(showsOnly("../src/sections/BurgerSection.tsx"));

describe("Burger in a freshly hydrated page", () => {
  test("a press opens the menu and turns the lines into a cross, the next closes it, and each setting changes the lines", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "burger", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "burger");
    const button = section.getByRole("button", { name: "Site menu", exact: true });
    const lines = section.locator(".osechi-Burger-burger");
    const menu = section.getByText("Home, Products and Contact", { exact: true });
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const turned = () =>
      lines.evaluate((element) => {
        const { a, b } = new DOMMatrix(getComputedStyle(element, "::before").transform);
        return Math.round((Math.atan2(b, a) * 180) / Math.PI);
      });
    const widthOf = async () => Number.parseFloat(await styleOf("width"));
    const styleOf = (property: string) =>
      lines.evaluate(
        (element, name) => getComputedStyle(element, "::before").getPropertyValue(name),
        property,
      );

    await caption(browser, component, "Before (closed): three level lines, and no menu.");
    expect(await turned()).toBe(0);
    expect(await menu.isVisible()).toBe(false);
    expect(await button.getAttribute("aria-expanded")).toBe("false");

    await button.click();
    await caption(
      browser,
      component,
      "After a press (opened): the lines are a cross, the menu shows.",
    );
    await expect.poll(turned).toBe(45);
    await menu.waitFor();
    expect(await button.getAttribute("aria-expanded")).toBe("true");

    await button.focus();
    await page.keyboard.press("Enter");
    await caption(browser, component, "After Enter (closed again): level lines, and no menu.");
    await expect.poll(turned).toBe(0);
    await menu.waitFor({ state: "hidden" });

    expect(await button.getAttribute("aria-expanded")).toBe("false");
    await caption(browser, component, "Left arrow: before (off). Opened, the lines are a cross.");
    await button.click();
    await expect.poll(turned).toBe(45);
    await toggle("Left arrow");
    await caption(browser, component, "Left arrow: after (on). Opened, they are a left arrow.");
    await expect.poll(turned).toBe(-45);
    await toggle("Left arrow");
    await button.click();
    await expect.poll(turned).toBe(0);

    await caption(browser, component, "Extra large: before (off). The lines are 24 pixels wide.");
    expect(await widthOf()).toBe(24);
    await toggle("Extra large");
    await caption(browser, component, "Extra large: after (on). The lines are 42 pixels wide.");
    expect(await widthOf()).toBe(42);

    await caption(
      browser,
      component,
      "Thin lines: before (off). A line is a twelfth of the width.",
    );
    expect(await styleOf("height")).toBe("3.5px");
    await toggle("Thin lines");
    await caption(browser, component, "Thin lines: after (on). A line is 1 pixel high.");
    expect(await styleOf("height")).toBe("1px");
    await toggle("Thin lines");

    await caption(browser, component, "Red lines: before (off). The lines have the text colour.");
    const before = await styleOf("background-color");
    await toggle("Red lines");
    await caption(browser, component, "Red lines: after (on). The lines are red.");
    await expect.poll(() => styleOf("background-color")).not.toBe(before);

    await caption(browser, component, "Turn slowly: before (off). The lines turn in 250 ms.");
    expect(await styleOf("transition-duration")).toBe("0.25s");
    await toggle("Turn slowly");
    await caption(browser, component, "Turn slowly: after (on). The lines turn in one second.");
    expect(await styleOf("transition-duration")).toBe("1s");
    await caption(browser, component, "Even pace: before (off). The turn starts and ends gently.");
    expect(await styleOf("transition-timing-function")).toBe("ease");
    await toggle("Even pace");
    await caption(browser, component, "Even pace: after (on). The turn keeps one speed.");
    expect(await styleOf("transition-timing-function")).toBe("linear");
    await button.click();
    await expect.poll(turned).toBe(45);
    await caption(browser, component, "The slow turn has ended in a cross.");
  });
});
