import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  timeGridNames,
  timeGridSectionId,
  timeGridSettings,
  timeGridTheme,
  timeGridTimes,
} from "#/src/sections/time-grid-setups.ts";
import { stableClass } from "../../../packages/core/src/stable-class.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/TimeGridSection.tsx"));

const component = "TimeGrid";
const control = `.${stableClass("TimeGrid", "control")}`;

describe("the TimeGrid section in a freshly hydrated page", () => {
  test("a press chooses a time and tells it to assistive technology, a press on another time moves the choice, and a second press on it keeps it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timeGridSectionId, component);
    const grid = inSection(playwrightPage(hydrated), timeGridSectionId).getByRole("group", {
      name: timeGridNames.own,
      exact: true,
    });
    const chosen = grid.getByRole("button", { pressed: true });

    await caption(browser, component, "Before: no time is chosen.");
    expect(await chosen.count()).toBe(0);

    await grid.getByRole("button", { name: timeGridTimes.second, exact: true }).click();
    await caption(browser, component, `After: a press chooses ${timeGridTimes.second}.`);
    await expect.poll(() => chosen.allTextContents()).toEqual([timeGridTimes.second]);

    const third = grid.getByRole("button", { name: timeGridTimes.third, exact: true });
    await third.click();
    await caption(browser, component, `After: a press on ${timeGridTimes.third} moves the choice.`);
    await expect.poll(() => chosen.allTextContents()).toEqual([timeGridTimes.third]);

    await third.click();
    await caption(browser, component, "After: a second press on it keeps it chosen.");
    expect(await chosen.allTextContents()).toEqual([timeGridTimes.third]);
  });

  test("with allowDeselect the app's own time follows a press, and a second press clears it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timeGridSectionId, component);
    const section = inSection(playwrightPage(hydrated), timeGridSectionId);
    const grid = section.getByRole("group", { name: timeGridNames.held, exact: true });
    const shown = section.getByRole("status", { name: timeGridNames.shown, exact: true });
    const last = grid.getByRole("button", { name: timeGridTimes.last, exact: true });

    await caption(browser, component, "Before: the app keeps 11:30, written by TimeValue below.");
    expect(await shown.textContent()).toBe("11:30 AM");

    await last.click();
    await caption(browser, component, "After: a press gives the app 13:30, written as 1:30 PM.");
    await expect.poll(() => shown.textContent()).toBe("1:30 PM");

    await last.click();
    await caption(browser, component, "After: a second press clears it.");
    await expect.poll(() => shown.textContent()).toBe(timeGridNames.nothing);
    expect(await grid.getByRole("button", { pressed: true }).count()).toBe(0);
  });

  test("a grid starts at its defaultValue, and a press moves the choice", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timeGridSectionId, component);
    const grid = inSection(playwrightPage(hydrated), timeGridSectionId).getByRole("group", {
      name: timeGridNames.settings,
      exact: true,
    });
    const chosen = grid.getByRole("button", { pressed: true });

    await caption(browser, component, `Before: the grid starts at ${timeGridTimes.second}.`);
    expect(await chosen.allTextContents()).toEqual([timeGridTimes.second]);
    await grid.getByRole("button", { name: timeGridTimes.last, exact: true }).click();
    await caption(browser, component, `After: a press moves the choice to ${timeGridTimes.last}.`);
    await expect.poll(() => chosen.allTextContents()).toEqual([timeGridTimes.last]);
  });

  test("Tab reaches each time, and Space and Enter choose it", async ({ browser, hydrated }) => {
    await focusOn(browser, timeGridSectionId, component);
    const page = playwrightPage(hydrated);
    const grid = inSection(page, timeGridSectionId).getByRole("group", {
      name: timeGridNames.own,
      exact: true,
    });
    const chosen = grid.getByRole("button", { pressed: true });
    await grid.getByRole("button", { name: timeGridTimes.first, exact: true }).focus();

    await caption(browser, component, `Before: focus is on ${timeGridTimes.first}.`);
    await page.keyboard.press("Space");
    await expect.poll(() => chosen.allTextContents()).toEqual([timeGridTimes.first]);
    await caption(browser, component, "After: Space chooses it.");

    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await caption(browser, component, "After: Tab goes to the next time and Enter chooses it.");
    await expect.poll(() => chosen.allTextContents()).toEqual([timeGridTimes.second]);
  });

  test("the provider's theme gives a TimeGrid its radius and its root class", async ({
    browser,
    hydrated,
    expected,
  }) => {
    await focusOn(browser, timeGridSectionId, component);
    const section = inSection(playwrightPage(hydrated), timeGridSectionId);
    const radiusIn = (name: string) =>
      section
        .getByRole("group", { name, exact: true })
        .locator(control)
        .first()
        .evaluate((button) => getComputedStyle(button).borderTopLeftRadius);
    const held = section.getByRole("group", { name: timeGridNames.held, exact: true });

    await caption(browser, component, "The second grid takes its small corners from the theme.");
    expect(await radiusIn(timeGridNames.held)).toBe(expected("--osechi-radius-xs"));
    expect(await radiusIn(timeGridNames.own)).toBe(expected("--osechi-radius-3xl"));
    expect((await held.getAttribute("class"))?.split(" ")).toContain(timeGridTheme.rootClass);
  });

  for (const { name, of, changes } of timeGridSettings) {
    test(`${name} changes a TimeGrid when it is switched on, and gives it back when it is switched off`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, timeGridSectionId, component);
      const settings = inSection(playwrightPage(hydrated), timeGridSectionId).getByRole("group", {
        name: timeGridNames.settings,
        exact: true,
      });
      const setting = settings.getByRole("checkbox", { name, exact: true });
      const buttons = settings.locator(control);
      const button = of === "first" ? buttons.first() : buttons.last();
      const look = () =>
        button.evaluate(
          (node, read) =>
            read === "text"
              ? (node.textContent ?? "")
              : getComputedStyle(node).getPropertyValue(read),
          changes,
        );

      const off = await look();
      await caption(
        browser,
        component,
        `Before: ${name} is off, and ${changes} of the ${of} time is ${off}.`,
      );
      await setting.check();
      await expect.poll(look).not.toBe(off);
      await caption(
        browser,
        component,
        `After: ${name} is on, and ${changes} of the ${of} time is ${await look()}.`,
      );
      await setting.uncheck();
      await expect.poll(look).toBe(off);
    });
  }
});
