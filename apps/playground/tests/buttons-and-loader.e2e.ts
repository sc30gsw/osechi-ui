import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { unstyledButtonSectionId } from "#/src/sections/unstyled-button-setups.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { openHydrated, test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { moving } from "#/tests/support/moving.ts";

const test = base.extend(
  showsOnly("../src/sections/UnstyledButtonSection.tsx", "../src/sections/LoaderSection.tsx"),
);
describe("UnstyledButton and Loader in a freshly hydrated page", () => {
  test("UnstyledButton defaults to type=button, handles clicks, and renders an anchor without type", async ({
    screen,
  }) => {
    const button = screen.getByTestId("unstyled-button-default");
    expect(await button.getAttribute("type")).toBe("button");
    expect(await button.textContent()).toBe("Count action (0)");

    await button.click();
    await expect.poll(() => button.textContent()).toBe("Count action (1)");

    const link = screen.getByTestId("unstyled-button-link");
    expect(await link.getAttribute("type")).toBeNull();
    expect(await link.getAttribute("href")).toBe(`#${unstyledButtonSectionId}`);
  });

  test("Loader renders oval, bars and dots with role=status and stops animation under reduced motion", async ({
    app,
    hydrated,
    screen,
    pagePath,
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

    await hydrated.emulateMedia({ reducedMotion: "reduce" });
    await openHydrated(app, hydrated, pagePath);
    const page = playwrightPage(hydrated);
    const reducedOval = page.getByTestId("loader-oval");
    const reducedBars = page.getByTestId("loader-bars");
    const reducedDots = page.getByTestId("loader-dots");
    expect(await moving(reducedOval)).toBe(false);
    expect(await moving(reducedBars)).toBe(false);
    expect(await moving(reducedDots)).toBe(false);
  });
});
