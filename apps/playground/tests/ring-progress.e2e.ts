import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "RingProgress";
const test = base.extend(showsOnly("../src/sections/RingProgressSection.tsx"));

describe("a ring of what is in stock", () => {
  test("follows its sections and settings, and tells of a section beside the pointer", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "ring-progress", component, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "ring-progress");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const bar = (name: string) => section.getByRole("progressbar", { name, exact: true });
    const ring = section.locator('[class*="RingProgress-root"]').first();

    await caption(browser, component, "Before: two sections, 65% filled.");
    expect(await bar("Sencha").getAttribute("aria-valuenow")).toBe("40");

    await press("More sencha");
    await caption(browser, component, "More sencha: after (on). The section grows.");
    await expect.poll(() => bar("Sencha").getAttribute("aria-valuenow")).toBe("60");
    await expect.poll(() => section.getByText("85%", { exact: true }).count()).toBe(1);

    const box = await ring.boundingBox();
    if (box === null) throw new Error("the ring is not drawn");
    await page.mouse.move(box.x + box.width * 0.88, box.y + box.height / 2, { steps: 8 });
    await caption(browser, component, "The pointer over sencha: after. A tooltip.");
    await expect.poll(() => inSection(page, "ring-progress-tooltip").isVisible()).toBe(true);

    await press("Round caps");
    await caption(browser, component, "Round caps: after (on).");
    await expect.poll(() => bar("Sencha").getAttribute("stroke-linecap")).toBe("round");

    await press("Segments");
    await caption(browser, component, "Segments: after (on). The ring reads as one.");
    await expect.poll(() => bar("Tea in stock").getAttribute("aria-valuenow")).toBe("85");
    expect(await ring.locator("circle").count()).toBe(20);

    await press("Starts at the bottom");
    await caption(browser, component, "Starts at the bottom: after (on).");
    await expect
      .poll(() =>
        ring.evaluate((read) => getComputedStyle(read).getPropertyValue("--rp-start-angle")),
      )
      .toBe("90deg");

    await press("Thin");
    await expect.poll(() => ring.locator("circle").first().getAttribute("stroke-width")).toBe("6");
  });
});
