import { expect } from "e2e";
import type config from "../../../../e2e.dev.config.ts";
import { tourValues } from "#/src/sections/tour-setups.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { openHydrated, servedInDevelopment, test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly, withParameter } from "#/tests/support/shows-only.ts";

const base = test.extend<{}, {}, typeof config>({}).extend(servedInDevelopment);
const configuredTest = base.extend(showsOnly("../../src/sections/TourSection.tsx"));

configuredTest(
  "a tour in place that is on as the page loads shows its step once hydrated, goes on and ends, and the page reports nothing",
  async ({ app, browser, hydrated, hydrationLimit, pagePath }) => {
    await openHydrated(
      app,
      browser,
      withParameter(pagePath, tourValues.openParameter),
      hydrationLimit,
    );
    const page = playwrightPage(hydrated);
    const tooltip = inSection(page, "tour").getByRole("dialog");
    const title = () => tooltip.getByRole("heading").textContent();
    const gapBelowTheTarget = () =>
      page.evaluate(() => {
        const shown = document.querySelector("#tour [role=dialog]");
        const target = document.querySelector("#tour-save");
        if (shown === null || target === null) return undefined;
        return Math.round(
          shown.getBoundingClientRect().top - target.getBoundingClientRect().bottom,
        );
      });

    await expect.poll(title).toBe("Save the page");
    await expect.poll(gapBelowTheTarget).toBe(12);
    await expect
      .poll(() => tooltip.evaluate((dialog) => dialog.contains(document.activeElement)))
      .toBe(true);
    await tooltip.getByRole("button", { name: "Next", exact: true }).click();
    await expect.poll(title).toBe("Read the report");
    await page.keyboard.press("Escape");
    await expect.poll(() => tooltip.count()).toBe(0);
  },
);
