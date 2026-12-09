import { describe } from "@e2e-dev/web";
import { type App, expect } from "e2e";
import { playwrightBrowser } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { computed, openPage } from "#/tests/support/playground.ts";

function playgroundUrl(app: App): string {
  if (app.baseUrl === undefined) throw new Error("the playground target has no base URL");
  return `${app.baseUrl}/`;
}

describe("UnstyledButton and Loader in a freshly hydrated page", () => {
  test("UnstyledButton defaults to type=button, handles clicks, and renders an anchor without type", async ({
    screen,
  }) => {
    const button = screen.getByTestId("unstyled-button-default");
    expect(await button.getAttribute("type")).toBe("button");
    expect(await button.textContent()).toBe("Unstyled action (0)");

    await button.click();
    await expect.poll(() => button.textContent()).toBe("Unstyled action (1)");

    const link = screen.getByTestId("unstyled-button-link");
    expect(await link.getAttribute("type")).toBeNull();
    expect(await link.getAttribute("href")).toBe("#unstyled-button");
  });

  test("Loader renders oval, bars and dots with role=status and stops animation under reduced motion", async ({
    app,
    browser,
    screen,
  }) => {
    const oval = screen.getByTestId("loader-oval");
    const bars = screen.getByTestId("loader-bars");
    const dots = screen.getByTestId("loader-dots");

    expect(await oval.getAttribute("role")).toBe("status");
    expect(await bars.getAttribute("role")).toBe("status");
    expect(await dots.getAttribute("role")).toBe("status");
    expect(await oval.getAttribute("aria-label")).toBe("Loading");
    expect(await oval.getAttribute("data-type")).toBe("oval");
    expect(await bars.getAttribute("data-type")).toBe("bars");
    expect(await dots.getAttribute("data-type")).toBe("dots");

    const { page, close } = await openPage(playwrightBrowser(browser), playgroundUrl(app), {
      reducedMotion: "reduce",
    });
    try {
      const reducedOval = page.getByTestId("loader-oval");
      const reducedBars = page.getByTestId("loader-bars");
      const reducedDots = page.getByTestId("loader-dots");
      expect(await computed(reducedOval, "animation-name")).toBe("none");
      expect(await computed(reducedBars, "animation-name")).toBe("none");
      expect(await computed(reducedDots, "animation-name")).toBe("none");
    } finally {
      await close();
    }
  });
});
