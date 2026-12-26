import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

const component = "ColorSwatch";

describe("ColorSwatches that choose a colour", () => {
  test("a pressed swatch gives its colour to the large one, and a see-through colour shows the squares behind", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "color-swatch", component);
    const section = inSection(playwrightPage(hydrated), "color-swatch");
    const large = section.getByRole("img");
    const swatch = (name: string) => section.getByRole("button", { name, exact: true });
    const shown = () =>
      large.evaluate((root) => ({
        name: root.getAttribute("aria-label"),
        layers: [...root.children].map((layer) => getComputedStyle(layer).backgroundColor),
      }));
    const pressed = async (name: string) => await swatch(name).getAttribute("aria-pressed");

    await caption(browser, component, "Before: Red is chosen, and the large swatch is red.");
    expect(await shown()).toMatchObject({ name: "Your label: Red" });
    expect((await shown()).layers).toContain("rgb(220, 38, 38)");
    expect(await pressed("Red")).toBe("true");

    await swatch("Blue").click();
    await caption(browser, component, "After: Blue is pressed, and the large swatch is blue.");
    expect(await shown()).toMatchObject({ name: "Your label: Blue" });
    expect((await shown()).layers).toContain("rgb(29, 78, 216)");
    expect([await pressed("Red"), await pressed("Blue")]).toEqual(["false", "true"]);

    await swatch("Green").press("Enter");
    await caption(
      browser,
      component,
      "By keyboard: Enter is pressed on Green, and the large swatch is green.",
    );
    expect((await shown()).layers).toContain("rgb(22, 101, 52)");

    await section.getByRole("checkbox", { name: "See-through", exact: true }).click();
    await caption(
      browser,
      component,
      "See-through: each colour is at 40%, and the squares behind it show.",
    );
    expect((await shown()).layers).toContain("rgba(22, 101, 52, 0.4)");
  });
});
