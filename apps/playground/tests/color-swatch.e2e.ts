import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/ColorSwatchSection.tsx"));

const component = "ColorSwatch";

describe("ColorSwatches that choose a colour", () => {
  test("a pressed swatch gives its colour to the large one, and See-through makes each colour translucent", async ({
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

    await caption(browser, component, "押す前：Red が選ばれ、大きな見本は赤。");
    expect(await shown()).toMatchObject({ name: "Your label: Red" });
    expect((await shown()).layers).toContain("rgb(220, 38, 38)");
    expect(await pressed("Red")).toBe("true");

    await swatch("Blue").click();
    await caption(browser, component, "Blue を押した後：大きな見本が青になった。");
    expect(await shown()).toMatchObject({ name: "Your label: Blue" });
    expect((await shown()).layers).toContain("rgb(29, 78, 216)");
    expect([await pressed("Red"), await pressed("Blue")]).toEqual(["false", "true"]);

    await swatch("Green").press("Enter");
    await caption(browser, component, "Green で Enter を押した後：大きな見本が緑になった。");
    expect((await shown()).layers).toContain("rgb(22, 101, 52)");

    await section.getByRole("checkbox", { name: "See-through", exact: true }).click();
    await caption(
      browser,
      component,
      "See-through をオンにした後：色が 40% になり、うしろの市松模様が見える。",
    );
    expect((await shown()).layers).toContain("rgba(22, 101, 52, 0.4)");
  });

  test("a swatch that is a button grows under the mouse and shrinks while it is pressed", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "color-swatch", component);
    const page = playwrightPage(hydrated);
    const blue = inSection(page, "color-swatch").getByRole("button", { name: "Blue", exact: true });
    const width = () => blue.evaluate((swatch) => swatch.getBoundingClientRect().width);
    const atRest = await width();

    await caption(browser, component, "マウスを乗せる前：見本の大きさはどれも同じ。");
    await blue.hover();
    await caption(browser, component, "Blue にマウスを乗せた後：Blue が少し大きくなった。");
    await expect.poll(width).toBeGreaterThan(atRest);
    await page.mouse.down();
    await caption(browser, component, "Blue を押したまま：少し小さくなった。");
    await expect.poll(width).toBeLessThan(atRest);
    await page.mouse.up();
    await caption(browser, component, "Blue を離した後：Blue が選ばれた。");
    expect(await blue.getAttribute("aria-pressed")).toBe("true");
  });

  for (const colorScheme of ["light", "dark"] as const) {
    test(`with forced colours and a ${colorScheme} palette the checkerboard stays, in squares that the text of the swatch stands out from`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, "color-swatch", component);
      const page = playwrightPage(hydrated);
      const section = inSection(page, "color-swatch");
      const large = section.getByRole("img");
      await section.getByRole("checkbox", { name: "See-through", exact: true }).click();
      await caption(browser, component, "切り替える前：ページが決めた色で、市松模様が見える。");
      await page.emulateMedia({ colorScheme, forcedColors: "active" });
      await caption(
        browser,
        component,
        `OS が ${colorScheme} の色を強制した後：市松模様は見えたまま。`,
      );

      const contrasts = await large.evaluate((root) => {
        const context = document.createElement("canvas").getContext("2d", {
          willReadFrequently: true,
        });
        if (context === null) throw new Error("no canvas to read a colour from");
        const lightness = (color: string) => {
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
          const [red = 0, green = 0, blue = 0] = [...context.getImageData(0, 0, 1, 1).data].map(
            (channel) => (channel / 255) ** 2.2,
          );
          return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
        };
        const text = lightness(getComputedStyle(root).color);
        return [...root.children]
          .map((layer) => getComputedStyle(layer).backgroundImage)
          .flatMap((image) => image.match(/(?:rgb|color)\([^)]*\)/g) ?? [])
          .map(lightness)
          .map((square) => (Math.max(square, text) + 0.05) / (Math.min(square, text) + 0.05));
      });

      expect(new Set(contrasts).size, "the squares' colours").toBeGreaterThan(1);
      expect(Math.min(...contrasts), "text against a square").toBeGreaterThan(7);
    });
  }
});
