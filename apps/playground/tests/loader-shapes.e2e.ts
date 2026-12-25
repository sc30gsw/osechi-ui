import type { Locator } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { moving } from "#/tests/support/moving.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/LoaderSection.tsx"));

const component = "Loader";
const sectionId = "loader";

const drawnWidth = (loader: Locator) =>
  loader.locator("svg").evaluate((svg) => getComputedStyle(svg).width);

const stroke = (loader: Locator) =>
  loader.locator("path").evaluate((path) => getComputedStyle(path).stroke);

describe("a Loader a user watches and presses", () => {
  test("a button inside a Loader counts each press", async ({ browser, hydrated }) => {
    await focusOn(browser, sectionId, component);
    const button = inSection(playwrightPage(hydrated), sectionId)
      .getByTestId("loader-children")
      .getByRole("button");
    await caption(
      browser,
      component,
      "Before: a Loader holds a button in place of its drawing. The button keeps its own size and reads 0 presses.",
    );
    expect(await button.textContent()).toBe("Cancel the upload (0)");
    await button.click();
    await caption(browser, component, "After: one press on the button. It reads 1.");
    await expect.poll(() => button.textContent()).toBe("Cancel the upload (1)");
  });

  test("the next loader replaces the oval with three bars, three dots and a custom text", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const loader = section.getByTestId("loader-switched");
    const next = section.getByRole("button", { name: "Show the next loader", exact: true });
    await caption(browser, component, "Before: the large loader is an oval that turns.");
    expect(await moving(loader)).toBe(true);

    await next.click();
    await caption(
      browser,
      component,
      "After: three bars. Each grows and fades in a moment after the one on its left.",
    );
    expect(await loader.locator("rect").count()).toBe(3);
    expect(await moving(loader)).toBe(true);

    await next.click();
    await caption(
      browser,
      component,
      "After: three dots. The middle one shrinks while the outer two grow.",
    );
    expect(await loader.locator("circle").count()).toBe(3);
    expect(await moving(loader)).toBe(true);

    await next.click();
    await caption(
      browser,
      component,
      "After: a custom loader, the text Working on it. Its own strong element is the root and keeps the name.",
    );
    expect(await loader.textContent()).toBe("Working on it");
    expect(await loader.evaluate((root) => root.localName)).toBe("strong");
    expect(await loader.getAttribute("aria-label")).toBe("Switched loader");
    expect(await loader.locator("svg").count()).toBe(0);
    expect(await moving(loader)).toBe(false);
  });

  test("an unstyled Loader keeps its size and stands still", async ({ browser, hydrated }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const loader = section.getByTestId("loader-switched");
    await caption(
      browser,
      component,
      "Before: the large loader with the library's styles. It turns.",
    );
    const styled = await drawnWidth(loader);
    expect(await moving(loader)).toBe(true);
    await section.getByRole("button", { name: "Unstyle the loader", exact: true }).click();
    await caption(
      browser,
      component,
      "After: the same loader with unstyled. It is drawn at the same size and stands still.",
    );
    expect(await drawnWidth(loader)).toBe(styled);
    expect(await moving(loader)).toBe(false);
  });

  test("a Loader given no colour takes the theme's shade of the primary in each scheme, as the button beside it does", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const loader = section.getByTestId("loader-sunset");
    const button = section.getByRole("button", {
      name: "Paint the loader in the sunset colour",
      exact: true,
    });
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const background = () => button.evaluate((root) => getComputedStyle(root).backgroundColor);
    await caption(
      browser,
      component,
      "Before: the light scheme. The loader has no colour given. It is the dark blue of the buttons beside it.",
    );
    const light = await stroke(loader);
    expect(light).toBe(await background());

    await press("Show it in the dark scheme");
    await caption(
      browser,
      component,
      "After: the dark scheme. The loader and the buttons take the other blue the theme names.",
    );
    await expect.poll(background).toBe(await stroke(loader));
    expect(await stroke(loader)).not.toBe(light);
  });

  test("a Loader takes a palette that only the theme defines, at the shade the theme gives each scheme", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const loader = section.getByTestId("loader-sunset");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    await caption(browser, component, "Before: the loader has no colour given. It is blue.");
    const unset = await stroke(loader);

    await press("Paint the loader in the sunset colour");
    await caption(
      browser,
      component,
      "After: color is sunset, a palette of the theme alone. The loader is dark red, the shade the theme names for the light scheme.",
    );
    expect(await stroke(loader)).not.toBe(unset);
    expect(await stroke(loader)).toBe("rgb(180, 73, 58)");

    await press("Show it in the dark scheme");
    await caption(
      browser,
      component,
      "After: the dark scheme. The same loader is light coral, the shade the theme names for the dark scheme.",
    );
    expect(await stroke(loader)).toBe("rgb(255, 160, 143)");

    await press("Show it in the light scheme");
    await press("Drop the sunset colour");
    await caption(browser, component, "After: the colour is taken away. The loader is blue again.");
    expect(await stroke(loader)).toBe(unset);
  });
});
