import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  dateFunctionsFields,
  type DateFunctionsField,
  dateFunctionsSectionId,
  dateFunctionsShown,
  sundayFirst,
} from "#/src/sections/date-functions-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DateFunctionsSection.tsx"));

const topic = "Date functions";

describe("the date functions of the playground", () => {
  test("each function answers for the dates and times given, and answers again when one changes", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dateFunctionsSectionId, topic);
    const section = inSection(playwrightPage(hydrated), dateFunctionsSectionId);
    const give = (field: DateFunctionsField, value: string) =>
      section.getByLabel(dateFunctionsFields[field].label, { exact: true }).fill(value);
    const answers = () =>
      section
        .locator("tr")
        .evaluateAll((rows) =>
          Object.fromEntries(
            rows.map(({ children }) => [children[0].textContent, children[1].textContent]),
          ),
        );

    await caption(browser, topic, "Before: the date is 2022-05-19 and the week starts on Monday.");
    expect(await answers()).toEqual(dateFunctionsShown);

    await section.getByLabel(sundayFirst, { exact: true }).check();
    await expect.poll(answers).toEqual({
      ...dateFunctionsShown,
      getStartOfWeek: "2022-05-15",
      getEndOfWeek: "2022-05-21",
      getMonthDays: "5 weeks, 2022-05-01 to 2022-06-04",
    });
    await caption(browser, topic, "After: the week starts on Sunday.");

    await give("comparison", "2022-06-01");
    await expect.poll(async () => (await answers()).isSameMonth).toBe("false");
    await caption(browser, topic, "After: 2022-06-01 is in another month.");

    await give("maxDate", "2022-05-10");
    await expect.poll(async () => (await answers()).clampDate).toBe("2022-05-10 00:00:00");
    await caption(browser, topic, "After: the latest date, 2022-05-10, takes the date's place.");

    await give("time", "13:00");
    await expect
      .poll(async () => {
        const { assignTime, isTimeBefore, isTimeAfter, getTimeRange } = await answers();
        return { assignTime, isTimeBefore, isTimeAfter, getTimeRange };
      })
      .toEqual({
        assignTime: "2022-05-19 13:00:00",
        isTimeBefore: "false",
        isTimeAfter: "true",
        getTimeRange: "",
      });
    await caption(browser, topic, "After: 13:00 is later than 12:00.");

    await give("maxDate", "");
    await give("minDate", "2999-01-01");
    await section.getByRole("button", { name: "Ask getDefaultClampedDate", exact: true }).click();
    await expect.poll(() => section.getByRole("status").textContent()).toBe("2999-01-01");
    await caption(browser, topic, "After: today is before 2999-01-01, so that day is given.");

    await give("minDate", "");
    await give("comparison", "2023-01-31");
    await give("date", "2023-01-04");
    await expect.poll(answers).toEqual({
      toDateString: "2023-01-04",
      toDateTimeString: "2023-01-04 00:00:00",
      getFormattedDate: "January 4, 2023",
      assignTime: "2023-01-04 13:00:00",
      clampDate: "2023-01-04 00:00:00",
      getQuarterStart: "2023-01-01",
      getStartOfWeek: "2023-01-01",
      getEndOfWeek: "2023-01-07",
      getMonthDays: "5 weeks, 2023-01-01 to 2023-02-04",
      isSameMonth: "true",
      isTimeBefore: "false",
      isTimeAfter: "true",
      getTimeRange: "",
    });
    await caption(
      browser,
      topic,
      "After: the date is 2023-01-04, and every answer about the date follows.",
    );
  });
});
