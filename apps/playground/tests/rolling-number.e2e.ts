import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "RollingNumber";
const test = base.extend(showsOnly("../src/sections/RollingNumberSection.tsx"));

describe("a balance that rolls to its new amount", () => {
  test("rolls up and down as the user pays in and takes out, and follows each setting", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "rolling-number", component);
    const section = inSection(playwrightPage(hydrated), "rolling-number");
    const balance = section.locator(".osechi-RollingNumber-root");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const name = () => balance.getAttribute("aria-label");
    const directions = () =>
      balance.evaluate((root) =>
        [...root.querySelectorAll(".osechi-RollingNumber-digitColumn")].map((column) =>
          column.getAttribute("data-direction"),
        ),
      );
    const moving = () => balance.evaluate((root) => root.getAnimations({ subtree: true }).length);

    await caption(browser, component, "Before: the balance stands still at $ 985.5.");
    expect(await name()).toBe("$ 985.5");
    expect(await directions()).toEqual([null, null, null, null]);

    await press("Pay in 25");
    await caption(browser, component, "After paying in 25: the digits that changed rolled up.");
    await expect.poll(name).toBe("$ 1,010.5");
    expect(await directions()).toEqual([null, "up", "up", "up", null]);
    await expect.poll(moving).toBe(0);

    await press("Take out 25");
    await caption(browser, component, "After taking out 25: they rolled down, the 1 went away.");
    await expect.poll(name).toBe("$ 985.5");
    expect(await directions()).toEqual(["down", "down", "down", "down", null]);

    await press("Pay the rent");
    await caption(browser, component, "After the rent: the balance is below zero.");
    await expect.poll(name).toBe("$ -514.5");

    await caption(browser, component, "Always two decimals: before (off).");
    await press("Always two decimals");
    await caption(browser, component, "Always two decimals: after (on). A zero fills the cents.");
    await expect.poll(name).toBe("$ -514.50");

    await press("Euros");
    await caption(browser, component, "Euros: after (on). The sign is behind, with a comma.");
    await expect.poll(name).toBe("-514,50 €");

    await press("Slow and even");
    await caption(browser, component, "Slow and even: before the change (on).");
    await press("Pay in 25");
    const timing = await balance.evaluate((root) => {
      const column = root.querySelector('.osechi-RollingNumber-digitColumn[data-direction="down"]');
      if (column === null) return undefined;
      const { animationDuration, animationTimingFunction } = getComputedStyle(column);
      return { animationDuration, animationTimingFunction };
    });
    await caption(browser, component, "Slow and even: after. The change takes 2 seconds.", 2400);
    expect(timing).toEqual({ animationDuration: "2s", animationTimingFunction: "linear" });
    await expect.poll(name).toBe("-489,50 €");

    await press("Own digit widths");
    await caption(browser, component, "Own digit widths: after (on). The font's own shapes.");
    await expect
      .poll(() => balance.evaluate((root) => getComputedStyle(root).fontVariantNumeric))
      .toBe("normal");

    await caption(
      browser,
      component,
      "Read each change: before (off). It is an image with a name.",
    );
    expect(await balance.getAttribute("role")).toBe("img");
    await press("Read each change");
    await press("Pay in 25");
    await caption(browser, component, "Read each change: after (on). A status reads the new text.");
    await expect.poll(() => section.getByRole("status").textContent()).toContain("-464,50 €");
    expect(await name()).toBeNull();
  });
});
