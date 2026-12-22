import type { Locator } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { moving } from "#/tests/support/moving.ts";
import { test } from "#/tests/support/e2e-playground.ts";

const component = "Loader";
const sectionId = "loader";

const startsOf = (loader: Locator, piece: "rect" | "circle") =>
  loader
    .locator(piece)
    .evaluateAll((pieces) => pieces.map((drawn) => getComputedStyle(drawn).animationDelay));

const drawnWidth = (loader: Locator) =>
  loader.locator("svg").evaluate((svg) => getComputedStyle(svg).width);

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
    expect(await startsOf(loader, "rect")).toEqual(["-0.24s", "-0.12s", "0s"]);
    expect(await moving(loader)).toBe(true);

    await next.click();
    await caption(
      browser,
      component,
      "After: three dots. The middle one shrinks while the outer two grow.",
    );
    expect(await startsOf(loader, "circle")).toEqual(["0s", "0.4s", "0s"]);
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
});
