import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  dateListBounds,
  dateListNames,
  dateLists,
  dateListSettings,
  dateListsSectionId,
  longLabels,
} from "#/src/sections/date-lists-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/DateListsSection.tsx"));
const title = "MonthsList, QuartersList and YearsList";

function listsIn(hydrated: Browser) {
  const section = inSection(playwrightPage(hydrated), dateListsSectionId);
  const table = (name: string) => section.getByRole("table", { name, exact: true });
  return {
    section,
    table,
    setting: (name: string) => section.getByRole("checkbox", { name, exact: true }),
    boxes: () =>
      Promise.all(
        dateLists.map(({ component }) =>
          table(dateListNames[component]).evaluate((list) => {
            const { width, height } = list.getBoundingClientRect();
            return `${width} x ${height}`;
          }),
        ),
      ),
  };
}

describe("the section of the three date lists in a freshly hydrated page", () => {
  for (const { component, picked, pickedDate } of dateLists) {
    test(`a press on ${picked} of the ${component} selects it, hands its first day to the app and makes it the tab stop`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, dateListsSectionId, title);
      const { table, section } = listsIn(hydrated);
      const list = table(dateListNames[component]);
      const control = list.getByRole("button", { name: picked, exact: true });

      await caption(browser, title, `Before: ${picked} is not selected.`);
      expect(await control.getAttribute("aria-pressed")).toBe("false");
      await control.click();
      await expect.poll(() => control.getAttribute("aria-pressed")).toBe("true");
      await expect
        .poll(() => section.getByRole("status").allTextContents())
        .toEqual(dateLists.map((other) => (other.component === component ? pickedDate : "")));
      expect(await list.locator('button[tabindex="0"]').allTextContents()).toEqual([picked]);
      await caption(
        browser,
        title,
        `After: ${picked} is selected, and the app holds ${pickedDate}.`,
      );
    });
  }

  test("another page writes its labels on the same buttons, and drops a selection of the page before", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dateListsSectionId, title);
    const { section, table } = listsIn(hydrated);
    const years = table(dateListNames.YearsList).getByRole("button");
    await years.first().evaluate((button) => button.setAttribute("data-first-year", ""));
    await years.nth(4).click();

    await caption(browser, title, "Before: the years 2020 to 2029, with 2024 selected.");
    await section.getByRole("button", { name: dateListNames.later }).click();
    await expect
      .poll(() => years.allTextContents())
      .toEqual(Array.from({ length: 10 }, (_, index) => String(2030 + index)));
    expect(await years.first().getAttribute("data-first-year")).toBe("");
    expect(await years.nth(4).getAttribute("aria-pressed")).toBe("false");
    await caption(browser, title, "After: the same buttons show 2030 to 2039.");
  });

  test("a change of the provider's locale renames the months at once", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dateListsSectionId, title);
    const { table, setting } = listsIn(hydrated);
    const third = table(dateListNames.MonthsList).getByRole("button").nth(2);

    await caption(browser, title, "Before: the months are in English.");
    expect(await third.textContent()).toBe("Mar");
    await setting(dateListNames.japanese).check();
    await expect.poll(() => third.textContent()).toBe("3月");
    await caption(browser, title, "After: the months are in Japanese.");
    await setting(dateListNames.japanese).uncheck();
    await expect.poll(() => third.textContent()).toBe("Mar");
  });

  for (const { component, picked } of dateLists) {
    test(`the format of the ${component} writes ${picked} as ${longLabels[component].picked} on the same button, and gives it back when it is taken away`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, dateListsSectionId, title);
      const { table, setting } = listsIn(hydrated);
      const list = table(dateListNames[component]);
      const short = list.getByRole("button", { name: picked, exact: true });
      await short.evaluate((button) => button.setAttribute("data-same-button", ""));
      const button = list.locator("[data-same-button]");

      await caption(browser, title, `Before: the button says ${picked}.`);
      await setting(dateListNames.longLabels).check();
      await expect.poll(() => button.textContent()).toBe(longLabels[component].picked);
      await caption(browser, title, `After: the button says ${longLabels[component].picked}.`);
      await setting(dateListNames.longLabels).uncheck();
      await expect.poll(() => button.textContent()).toBe(picked);
    });
  }

  test("minDate and maxDate disable what lies outside them, up to the month, the quarter and the year that hold them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dateListsSectionId, title);
    const { table, setting } = listsIn(hydrated);
    await caption(browser, title, "Before: nothing is disabled.");
    await setting(dateListBounds.name).check();
    for (const { component } of dateLists) {
      const disabled = table(dateListNames[component]).locator("button:disabled");
      await expect
        .poll(() => disabled.allTextContents())
        .toEqual(dateListBounds.disabled[component]);
    }
    await caption(browser, title, "After: from 20 May 2024 to 20 August 2026.");
  });

  for (const { name } of dateListSettings) {
    test(`${name} changes the box of each list when it is switched on, and gives it back when it is switched off`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, dateListsSectionId, title);
      const { boxes, setting } = listsIn(hydrated);
      const before = await boxes();
      await caption(browser, title, `Before: ${name} is off.`);
      await setting(name).check();
      await expect
        .poll(async () => (await boxes()).filter((box, at) => box === before[at]))
        .toEqual([]);
      await caption(browser, title, `After: ${name} is on.`);
      await setting(name).uncheck();
      await expect.poll(boxes).toEqual(before);
    });
  }

  test("the app's own class and a style prop win over the look of a QuartersList", async ({
    browser,
    hydrated,
    expected,
  }) => {
    await focusOn(browser, dateListsSectionId, title);
    const { table } = listsIn(hydrated);
    await caption(browser, title, "The last list has the page's own red class and margin.");
    const look = await table(dateListNames.own).evaluate((list) => {
      const { backgroundColor, marginTop } = getComputedStyle(list);
      return { backgroundColor, marginTop };
    });
    expect(look).toEqual({
      backgroundColor: "oklch(0.58 0.22 20)",
      marginTop: expected("--osechi-spacing-md"),
    });
  });
});
