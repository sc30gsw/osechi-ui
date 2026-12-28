import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { tabsSectionId } from "#/src/sections/tabs-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import {
  held,
  optional,
  panelOf,
  stateOf,
  tabList,
  tabNamed,
  tabNames,
} from "#/tests/support/tabs.ts";

const test = base.extend(showsOnly("../src/sections/TabsSection.tsx"));

const component = "Tabs";
const { notes } = tabNames.optional;
const { classed, kept } = tabNames.held;

describe("a key that leaves focus on its tab", () => {
  test("in a list that does not wrap and may deselect, an arrow with no tab to move to deselects the tab and closes its panel, Home selects it again, and a second Home keeps it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, tabsSectionId, component);
    const page = playwrightPage(hydrated);
    const tab = tabNamed(page, optional, notes);
    const selected = {
      selected: notes,
      focused: notes,
      shown: [panelOf(notes)],
      tabStops: [notes],
    };

    await tabList(page, optional).scrollIntoViewIfNeeded();
    await tab.click();
    await caption(browser, component, `Before: ${notes} is selected and its panel shows.`);
    await expect.poll(() => stateOf(page, optional)).toEqual(selected);

    await page.keyboard.press("ArrowLeft");
    await caption(
      browser,
      component,
      `After ArrowLeft: no enabled tab is on the left, so ${notes} is deselected. Focus stays on it.`,
    );
    await expect
      .poll(() => stateOf(page, optional))
      .toEqual({ selected: null, focused: notes, shown: [], tabStops: [notes] });

    await page.keyboard.press("Home");
    await caption(browser, component, `After Home: ${notes} is selected again.`);
    await expect.poll(() => stateOf(page, optional)).toEqual(selected);

    await page.keyboard.press("Home");
    await caption(browser, component, `After Home again: ${notes} stays selected.`);
    expect(await stateOf(page, optional)).toEqual(selected);
  });

  test("while the app holds its value, each End on the last tab asks the app for that tab again", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, tabsSectionId, component);
    const page = playwrightPage(hydrated);
    const requests = inSection(page, tabsSectionId).getByRole("status", {
      name: "Held requests",
      exact: true,
    });

    await tabList(page, held).scrollIntoViewIfNeeded();
    await tabNamed(page, held, classed).click();
    await caption(browser, component, `Before: the app keeps ${kept} and heard one request.`);
    await expect.poll(() => requests.textContent()).toBe("1");

    await page.keyboard.press("End");
    await caption(browser, component, `After End on ${classed}: the app heard a second request.`);
    await expect.poll(() => requests.textContent()).toBe("2");
    expect(await stateOf(page, held)).toMatchObject({ selected: kept, focused: classed });
  });
});
