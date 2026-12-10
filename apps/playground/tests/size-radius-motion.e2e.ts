import { describe } from "@e2e-dev/web";
import { type App, expect } from "e2e";
import {
  sizeRadiusMotionNames,
  sizeRadiusMotionValues,
} from "#/src/sections/size-radius-motion-setups.ts";
import { playwrightBrowser } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { computed, openPage } from "#/tests/support/playground.ts";

function playgroundUrl(app: App): string {
  if (app.baseUrl === undefined) throw new Error("the playground target has no base URL");
  return `${app.baseUrl}/`;
}

describe("the Size, radius and motion section in a freshly hydrated page", () => {
  test("the toggle fades the panel out over its duration and back in, and the Button moves with its transitions", async ({
    app,
    browser,
  }) => {
    const { page, close } = await openPage(playwrightBrowser(browser), playgroundUrl(app));
    try {
      const toggle = page.getByRole("button", { name: sizeRadiusMotionNames.toggle, exact: true });
      const panel = page.getByText(sizeRadiusMotionNames.panel, { exact: true });

      expect(await computed(toggle, "transition-property")).toBe(
        "transform, background-color, box-shadow",
      );
      await toggle.click();
      await expect.poll(() => panel.evaluate((node) => node.style.opacity)).toBe("0");
      expect(await computed(panel, "transition-duration")).toBe(
        `${sizeRadiusMotionValues.duration / 1000}s`,
      );
      await expect.poll(() => panel.count()).toBe(0);

      await toggle.click();
      await expect.poll(() => panel.evaluate((node) => node.style.opacity)).toBe("1");
      await expect.poll(() => panel.isVisible()).toBe(true);
    } finally {
      await close();
    }
  });

  test("where the user asks for reduced motion, the panel goes and comes with no transition, and the Button has none", async ({
    app,
    browser,
  }) => {
    const { page, close } = await openPage(playwrightBrowser(browser), playgroundUrl(app), {
      reducedMotion: "reduce",
    });
    try {
      const toggle = page.getByRole("button", { name: sizeRadiusMotionNames.toggle, exact: true });
      const panel = page.getByText(sizeRadiusMotionNames.panel, { exact: true });

      expect(await computed(toggle, "transition-property")).toBe("none");
      expect(await computed(panel, "transition-duration")).toBe("0s");
      await toggle.click();
      await expect.poll(() => panel.count(), { timeout: 200 }).toBe(0);
      await toggle.click();
      await expect.poll(() => panel.isVisible(), { timeout: 200 }).toBe(true);
      expect(await computed(panel, "opacity")).toBe("1");
    } finally {
      await close();
    }
  });
});
