import { expect, test } from "vite-plus/test";
import { dateLabel, defaultLabelFormats, weekdayLabels } from "#/src/internal-labels.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

onEveryTemporal(() => {
  test("names the weekdays of the locale from Monday", () => {
    expect(weekdayLabels({ locale: "en" })).toEqual(["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]);
    expect(weekdayLabels({ locale: "ru" })).toEqual(["пн", "вт", "ср", "чт", "пт", "сб", "вс"]);
  });

  test.each(["", " ", "e", "en--US", "日本語"])(
    "a locale that is no language tag, %j, writes English names",
    (locale) => {
      expect(dateLabel("2021-09-03", { format: "MMMM", locale })).toBe("September");
      expect(weekdayLabels({ locale })[0]).toBe("Mo");
    },
  );

  test("starts at the first day of the week it is given", () => {
    expect(weekdayLabels({ locale: "en", firstDayOfWeek: 0 })[0]).toBe("Su");
    expect(weekdayLabels({ locale: "en", firstDayOfWeek: 6 })).toEqual([
      "Sa",
      "Su",
      "Mo",
      "Tu",
      "We",
      "Th",
      "Fr",
    ]);
  });

  test("takes a format string or a function of the date", () => {
    expect(weekdayLabels({ locale: "en", format: "dddd" })).toEqual([
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ]);
    expect(weekdayLabels({ locale: "en", format: (date) => new Date(date).getUTCDay() })).toEqual([
      1, 2, 3, 4, 5, 6, 0,
    ]);
  });

  test.each([
    ["dateValue", "September 3, 2021"],
    ["monthValue", "September 2021"],
    ["yearValue", "2021"],
    ["quarterValue", "Q3 2021"],
    ["weekValue", "Sep 3, 2021"],
    ["monthLevel", "September 2021"],
    ["monthControl", "Sep"],
    ["quarterControl", "Q3"],
    ["weekday", "Fr"],
    ["dayName", "3 September 2021"],
  ] as const)("the default format of %s writes %s", (name, label) => {
    expect(dateLabel("2021-09-03", { format: defaultLabelFormats[name], locale: "en" })).toBe(
      label,
    );
  });
});
