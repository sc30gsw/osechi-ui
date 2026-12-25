import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/TabsLoadingSection.tsx"));

const component = "Tabs";

describe("a list of tabs that grows as its page loads", () => {
  test("a press and an arrow key each select their tab at once while the load runs", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tabs-loading", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "tabs-loading");
    const add = section.getByRole("button", { name: "Add notes and reload", exact: true });
    const tab = (name: string) => section.getByRole("tab", { name, exact: true });
    const panel = (name: string) => section.getByRole("tabpanel", { name, exact: true });
    const isSelected = (name: string) => tab(name).getAttribute("aria-selected");

    await add.click();
    await expect.poll(() => tab("Notes").isVisible()).toBe(true);
    await expect.poll(() => add.getAttribute("data-loading")).not.toBe(null);
    await caption(
      browser,
      component,
      "Before: Members is selected. A tab was added, and a load runs.",
    );
    expect(await isSelected("Members")).toBe("true");

    await tab("Plan").click();
    await expect.poll(() => isSelected("Plan"), { timeout: 2000 }).toBe("true");
    expect(await panel("Plan").textContent()).toBe("Ship in March");
    await caption(browser, component, "After a press on Plan: Plan is selected, with no wait.");

    await page.keyboard.press("ArrowRight");
    await expect.poll(() => isSelected("Notes"), { timeout: 2000 }).toBe("true");
    expect(await panel("Notes").textContent()).toBe("Ask about the date");
    await caption(
      browser,
      component,
      "After the right arrow key: Notes is selected, with no wait.",
    );
    expect(await add.getAttribute("data-loading")).not.toBe(null);
  });
});
