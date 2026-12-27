import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  grownList,
  lookPanelOf,
  ownTabStopList,
  ownVariantList,
  pillsList,
  tabsLooksNames,
  tabsLooksValues,
  unstyledList,
} from "#/src/sections/tabs-looks-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { computed } from "#/tests/support/playground.ts";
import { selectionMark, tabList } from "#/tests/support/tabs.ts";

const test = base.extend(showsOnly("../src/sections/TabsLooksSection.tsx"));

const component = "Tabs";
const sectionId = tabsLooksValues.href.slice(1);
const { first, second, third } = tabsLooksNames;

function tabsOf(page: Page, list: string) {
  return inSection(page, sectionId)
    .getByRole("tablist", { name: list, exact: true })
    .getByRole("tab");
}

async function widthsOf(page: Page, list: string): Promise<number[]> {
  const boxes = await tabsOf(page, list).evaluateAll((tabs) =>
    tabs.map((tab) => Math.round(tab.getBoundingClientRect().width)),
  );
  return [...new Set(boxes)];
}

const slides = [
  { list: "Default variant", mark: "The line" },
  { list: "Outline variant", mark: "The round edge" },
  { list: pillsList, mark: "The pill" },
  { list: "Inset variant", mark: "The short line" },
  { list: "Pill-compact variant", mark: "The small pill" },
  { list: "Contained variant", mark: "The pill" },
  { list: "Enclosed variant", mark: "The open edge" },
  { list: "Vertical on the left", mark: "The line" },
];

describe("the mark of the selected tab", () => {
  test("it slides to the tab a user picks and then stays with that tab, in every variant", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);

    for (const { list, mark: drawn } of slides) {
      const shown = tabList(page, list);
      const mark = selectionMark(shown);
      await shown.scrollIntoViewIfNeeded();
      await caption(
        browser,
        component,
        `Before, ${list}: ${first} is selected. ${drawn} is on it.`,
      );
      await expect.poll(() => mark.count()).toBe(0);
      const slid = shown.evaluate(
        (element: HTMLElement) =>
          new Promise<string>((resolve) => {
            element.addEventListener("transitionrun", ({ propertyName, target }) => {
              if ((target as Element).role === "presentation") resolve(propertyName);
            });
          }),
      );
      await tabsOf(page, list).nth(2).click();
      await caption(browser, component, `After: a press on ${third}. ${drawn} slides to it.`);
      expect(["left", "top", "width", "height"]).toContain(await slid);
      await expect.poll(() => mark.count()).toBe(0);
    }
  });
});

describe("a member of Tabs with its own props", () => {
  test("every tab of a grown list is as wide as the others, whatever its label", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);

    await tabsOf(page, "Default variant").first().scrollIntoViewIfNeeded();
    await caption(
      browser,
      component,
      "Before: a list without grow. Each tab is as wide as its label, so the first one is wider.",
    );
    expect((await widthsOf(page, "Default variant")).length).toBeGreaterThan(1);

    await tabsOf(page, grownList).first().scrollIntoViewIfNeeded();
    await caption(
      browser,
      component,
      "After: a list with grow. The three tabs have one width and fill the list.",
    );
    expect(await widthsOf(page, grownList)).toHaveLength(1);
  });

  test("a tab with its own variant is drawn as a pill while the other tabs keep the line", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const own = tabsOf(page, ownVariantList).nth(0);
    const other = tabsOf(page, ownVariantList).nth(1);
    const pill = tabsOf(page, pillsList).nth(0);

    await tabsOf(page, "Default variant").first().scrollIntoViewIfNeeded();
    await caption(
      browser,
      component,
      "Before: no tab has a variant of its own. First, the selected one, has the line of the list.",
    );
    expect(await tabsOf(page, "Default variant").first().getAttribute("data-variant")).toBe(
      "default",
    );

    await own.scrollIntoViewIfNeeded();
    await caption(
      browser,
      component,
      'After: First has variant="pills" of its own. It is a filled pill, and the others keep the line.',
    );
    expect(await own.getAttribute("data-variant")).toBe("pills");
    expect(await other.getAttribute("data-variant")).toBe("default");
    expect(await computed(own, "background-color")).toBe(await computed(pill, "background-color"));
    expect(await computed(own, "border-radius")).toBe(await computed(pill, "border-radius"));
  });

  test("Tab goes from the selected tab to the tab whose own tabindex is 0", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const focused = () => page.evaluate(() => document.activeElement?.textContent ?? "");

    await tabsOf(page, "Default variant").nth(1).click();
    await caption(
      browser,
      component,
      `Before: ${second} is selected and no tab has a tabindex of its own. Tab leaves the list.`,
    );
    await page.keyboard.press("Tab");
    expect(await focused()).toContain("panel of Default variant");

    await tabsOf(page, ownTabStopList).nth(0).click();
    await caption(
      browser,
      component,
      `After: ${first} is selected and ${third} has tabindex={0} of its own. Tab stops on ${third}.`,
    );
    await page.keyboard.press("Tab");
    await caption(browser, component, `Focus is on ${third}. ${first} stays selected.`);
    expect(await focused()).toBe(third);
    expect(await tabsOf(page, ownTabStopList).nth(0).getAttribute("aria-selected")).toBe("true");
  });

  test("an unstyled Tabs drops the look of its list, tabs and panels, and still selects a tab", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const listOf = (list: string) => tabsOf(page, list).first().locator("..");

    await tabsOf(page, pillsList).first().scrollIntoViewIfNeeded();
    await caption(
      browser,
      component,
      "Before: the pills variant. The list is a filled row, and the selected tab is a pill.",
    );
    expect(await computed(listOf(pillsList), "display")).toBe("flex");
    expect(await computed(tabsOf(page, pillsList).first(), "border-radius")).not.toBe("0px");

    await tabsOf(page, unstyledList).first().scrollIntoViewIfNeeded();
    await caption(
      browser,
      component,
      "After: the same Tabs with unstyled. The list is a plain block, and its tabs are the browser's own buttons.",
    );
    expect(await computed(listOf(unstyledList), "display")).toBe("block");
    expect(await computed(tabsOf(page, unstyledList).first(), "border-radius")).toBe("0px");

    await tabsOf(page, unstyledList).nth(1).click();
    await caption(browser, component, `A click still selects ${second} and shows its panel.`);
    expect(await tabsOf(page, unstyledList).nth(1).getAttribute("aria-selected")).toBe("true");
    const panel = (tab: string) =>
      inSection(page, sectionId).getByText(lookPanelOf(unstyledList, tab), { exact: true });
    expect(await panel(second).isVisible()).toBe(true);
    expect(await panel(first).isVisible()).toBe(false);
  });

  test("with forced colours the selected tab of every variant draws an edge or a line, and the others draw none", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    await page.emulateMedia({ forcedColors: "active" });
    const edges = (list: string) =>
      tabsOf(page, list).evaluateAll((tabs) =>
        tabs.map((tab) => {
          const line = getComputedStyle(tab, "::after");
          const drawn =
            Number.parseFloat(getComputedStyle(tab).borderTopWidth) +
            Number.parseFloat(getComputedStyle(tab).borderLeftWidth) +
            Number.parseFloat(getComputedStyle(tab).borderBottomWidth) +
            (line.content === "none" ? 0 : Number.parseFloat(line.borderTopWidth));
          return drawn > 0;
        }),
      );

    for (const { list } of slides) {
      await tabList(page, list).scrollIntoViewIfNeeded();
      await caption(browser, component, `Forced colours, ${list}: only ${first} draws its edge.`);
      expect(await edges(list)).toEqual([true, false, false]);
    }
  });
});
