import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  levelGroupNames,
  levelGroupSettings,
  levelGroupsSectionId,
} from "#/src/sections/level-groups-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

const component = "Groups of levels";

describe("the level groups section in a freshly hydrated page", () => {
  test("two months stand side by side, one arrow at each end, and turn together", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, levelGroupsSectionId, component);
    const months = inSection(playwrightPage(hydrated), levelGroupsSectionId).getByRole("group", {
      name: levelGroupNames.months,
    });
    const labels = months.locator("[data-level-control]");
    const press = (name: string) => months.getByRole("button", { name, exact: true }).click();

    expect(await labels.allTextContents()).toEqual(["March 2026", "April 2026"]);
    expect(
      await labels.evaluateAll((all) => all.map((label) => label.getAttribute("aria-label"))),
    ).toEqual(["March 2026, the month shown", "April 2026, the month shown"]);
    expect(await months.getByRole("button", { name: "Previous", exact: true }).count()).toBe(1);
    expect(await months.getByRole("button", { name: "Next", exact: true }).count()).toBe(1);
    await caption(browser, component, "Before: March and April, one arrow at each end.");

    await press("20 April 2026");
    await expect
      .poll(() => months.getByLabel(levelGroupNames.chosen).textContent())
      .toBe("2026-04-20");
    await caption(browser, component, "A press chose 20 April, in the second month.");
    await press("Next");
    await expect.poll(() => labels.allTextContents()).toEqual(["April 2026", "May 2026"]);
    await caption(browser, component, "The right arrow turned both months.");
    await press("Previous");
    await expect.poll(() => labels.allTextContents()).toEqual(["March 2026", "April 2026"]);
  });

  test("the arrow keys cross from one month to the next and turn the page past the last one", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, levelGroupsSectionId, component);
    const months = inSection(playwrightPage(hydrated), levelGroupsSectionId).getByRole("group", {
      name: levelGroupNames.months,
    });
    const labels = months.locator("[data-level-control]");
    const focused = () => months.locator("td button:focus").getAttribute("aria-label");
    const press = async (key: string, day: string) => {
      await hydrated.keyboard.press(key);
      await expect.poll(focused).toBe(day);
    };

    await months.getByRole("button", { name: "31 March 2026", exact: true }).first().focus();
    await caption(browser, component, "Before: the focus is on 31 March.");
    await press("ArrowRight", "1 April 2026");
    expect(await labels.allTextContents()).toEqual(["March 2026", "April 2026"]);
    await caption(browser, component, "The right arrow key went to 1 April, in the second month.");
    await press("PageDown", "1 May 2026");
    await expect.poll(() => labels.allTextContents()).toEqual(["April 2026", "May 2026"]);
    await caption(browser, component, "Page Down turned the page and the focus is on 1 May.");
    await press("ArrowUp", "24 April 2026");
    await press("End", "26 April 2026");
    await press("Home", "20 April 2026");
    await press("PageUp", "20 March 2026");
    await expect.poll(() => labels.allTextContents()).toEqual(["March 2026", "April 2026"]);
    await caption(browser, component, "Page Up turned back, to 20 March.");
  });

  test("a group whose app turns no page keeps the focus at its last day", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, levelGroupsSectionId, component);
    const months = inSection(playwrightPage(hydrated), levelGroupsSectionId).getByRole("group", {
      name: levelGroupNames.declines,
    });
    const last = months.getByRole("button", { name: "3 May 2026", exact: true });
    await last.focus();
    await hydrated.keyboard.press("ArrowRight");
    expect(await last.evaluate((day) => day.matches(":focus"))).toBe(true);
    expect(await months.locator("[data-level-control]").allTextContents()).toEqual([
      "March 2026",
      "April 2026",
    ]);
    await caption(
      browser,
      component,
      "This app gives no handler, so the focus stays on 3 May, the last day shown.",
    );
  });

  test("a LevelsGroup lays out the page's own levels, and the app's class and style prop win", async ({
    browser,
    hydrated,
    expected,
  }) => {
    await focusOn(browser, levelGroupsSectionId, component);
    const own = inSection(playwrightPage(hydrated), levelGroupsSectionId).getByRole("group", {
      name: levelGroupNames.own,
    });
    await caption(browser, component, "Two levels of the app, on its red background and padding.");
    expect(
      await own.evaluate((root) => {
        const { backgroundColor, paddingTop, columnGap } = getComputedStyle(root);
        return { backgroundColor, paddingTop, columnGap };
      }),
    ).toEqual({
      backgroundColor: "oklch(0.58 0.22 20)",
      paddingTop: expected("--osechi-spacing-md"),
      columnGap: expected("--osechi-spacing-md"),
    });
  });

  for (const { name } of levelGroupSettings) {
    test(`${name} changes all four groups when it is switched on, and gives them back when it is switched off`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, levelGroupsSectionId, component);
      const others = inSection(playwrightPage(hydrated), levelGroupsSectionId).getByRole("group", {
        name: levelGroupNames.others,
      });
      const setting = others.getByRole("checkbox", { name, exact: true });
      const shown = () =>
        others.locator(":scope > div").evaluateAll((groups) =>
          groups.map((group) =>
            [group, ...group.querySelectorAll("div, table, td, button")]
              .map((element) => {
                const { width, height } = element.getBoundingClientRect();
                return `${width} x ${height} ${element.matches(":disabled")}`;
              })
              .join(),
          ),
        );
      const before = await shown();
      expect(before).toHaveLength(4);
      await caption(browser, component, `Before: ${name} is not chosen.`);
      await setting.click();
      await expect
        .poll(async () => {
          const after = await shown();
          return after.map((group, index) => group !== before[index]);
        })
        .toEqual([true, true, true, true]);
      await caption(browser, component, `After: ${name} changed all four groups.`);
      await setting.click();
      await expect.poll(shown).toEqual(before);
    });
  }
});
