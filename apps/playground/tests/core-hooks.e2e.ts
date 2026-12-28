import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/CoreHooksSection.tsx"));

const sectionId = "core-hooks";
const height = 720;

describe("the core hooks on a freshly hydrated page", () => {
  test("createMatches gives the value of the width the viewport has, and follows a resize both ways", async ({
    browser,
    hydrated,
  }) => {
    const name = "createMatches";
    await focusOn(browser, sectionId, name);
    const columns = inSection(playwrightPage(hydrated), sectionId).getByTestId(
      "core-hooks-columns",
    );

    await browser.setViewport({ width: 1280, height });
    await expect.poll(() => columns.textContent()).toBe("4");
    await caption(browser, name, "Before: 1280 px wide, lg is reached. 4 columns.");
    await browser.setViewport({ width: 1000, height });
    await expect.poll(() => columns.textContent()).toBe("3");
    await caption(
      browser,
      name,
      "After: 1000 px wide, the width of its own is reached. 3 columns.",
    );
    await browser.setViewport({ width: 900, height });
    await expect.poll(() => columns.textContent()).toBe("2");
    await caption(browser, name, "After: 900 px wide, md has no value, so sm's. 2 columns.");
    await browser.setViewport({ width: 500, height });
    await expect.poll(() => columns.textContent()).toBe("1");
    await caption(browser, name, "After: 500 px wide, below sm. base, 1 column.");
    await browser.setViewport({ width: 1280, height });
    await expect.poll(() => columns.textContent()).toBe("4");
    await caption(browser, name, "After: 1280 px wide again. 4 columns.");
  });

  test("createDelayedHover opens and closes after the delays, keeps the content open when the pointer comes back, and acts at once without delays", async ({
    browser,
    hydrated,
  }) => {
    const name = "createDelayedHover";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const target = section.getByRole("button", { name: "Opening hours", exact: true });
    const heading = section.getByRole("heading", { name: "Core hooks", exact: true });
    const hours = section.getByTestId("core-hooks-hours");

    await caption(browser, name, "Before: the pointer is away and the hours are closed.");
    expect(await hours.count()).toBe(0);
    await target.hover();
    expect(await hours.count()).toBe(0);
    await expect.poll(() => hours.count()).toBe(1);
    await caption(browser, name, "After 500 ms on the button: the hours are open.");
    await heading.hover();
    await target.hover();
    await caption(browser, name, "The pointer left and came back within 1000 ms: still open.");
    await page.waitForTimeout(1_200);
    expect(await hours.count()).toBe(1);
    await heading.hover();
    expect(await hours.count()).toBe(1);
    await expect.poll(() => hours.count()).toBe(0);
    await caption(browser, name, "After 1000 ms away: the hours are closed.");

    await section.getByRole("checkbox").uncheck();
    await caption(browser, name, "Before: the delays are off and the hours are closed.");
    await target.hover();
    expect(await hours.count()).toBe(1);
    await caption(browser, name, "After: with no delay the hours open at once.");
    await heading.hover();
    expect(await hours.count()).toBe(0);
    await caption(browser, name, "After: with no delay they close at once.");
  });

  test("createHovered holds the index of the hovered item, and -1 once the pointer leaves the list", async ({
    browser,
    hydrated,
  }) => {
    const name = "createHovered";
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const hovered = section.getByTestId("core-hooks-hovered");

    await expect.poll(() => hovered.textContent()).toBe("-1");
    await caption(browser, name, "Before: no item is hovered. The index is -1.");
    await section.getByText("Datemaki", { exact: true }).hover();
    await expect.poll(() => hovered.textContent()).toBe("1");
    await caption(browser, name, "After: Datemaki is hovered. The index is 1 and it turns bold.");
    await section.getByText("Kazunoko", { exact: true }).hover();
    await expect.poll(() => hovered.textContent()).toBe("2");
    await caption(browser, name, "After: Kazunoko is hovered. The index is 2.");
    await section.getByRole("heading", { name: "Core hooks", exact: true }).hover();
    await expect.poll(() => hovered.textContent()).toBe("-1");
    await caption(browser, name, "After: the pointer left the list. The index is -1 again.");
  });
});
