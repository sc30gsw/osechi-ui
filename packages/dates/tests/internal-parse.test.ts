import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { formatDateTime } from "#/src/internal-format.ts";
import { parseDateTime } from "#/src/internal-parse.ts";
import { platformTemporal } from "#/src/internal-temporal.ts";
import { dateTimeStringOf } from "#/src/internal-values.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

function read(text: string, format: string, locale = "en"): string | null {
  const today = platformTemporal().PlainDate.from("2022-05-17");
  const dateTime = parseDateTime(text, { format, locale, today });
  return dateTime === null ? null : dateTimeStringOf(dateTime);
}

const formatsThatHoldADate = [
  "YYYY-MM-DD HH:mm:ss",
  "YYYYMMDDHHmmss",
  "MMMM D, YYYY h:mm:ss A",
  "dddd, Do MMM YYYY, hh:mm:ss a",
  "ddd D MMMM YYYY H:m:s",
  "[on] dd D/M/YYYY [at] H.m.s",
];

const locales = [
  "en",
  "en-GB",
  "de",
  "fr",
  "ru",
  "cs",
  "ca",
  "tr",
  "ja",
  "zh-CN",
  "ko",
  "ar",
  "vi",
];

onEveryTemporal(() => {
  test.each([
    ["09/13/2021", "MM/DD/YYYY", "2021-09-13 00:00:00"],
    ["9/3/2021", "MM/DD/YYYY", "2021-09-03 00:00:00"],
    ["September 13, 2021", "MMMM D, YYYY", "2021-09-13 00:00:00"],
    ["  sep 13, 2021 ", "MMMM D, YYYY", "2021-09-13 00:00:00"],
    ["13th September 2021", "Do MMMM YYYY", "2021-09-13 00:00:00"],
    ["13.09.68", "DD.MM.YY", "2068-09-13 00:00:00"],
    ["13.09.69", "DD.MM.YY", "1969-09-13 00:00:00"],
    ["2021-09-13 12:05 AM", "YYYY-MM-DD hh:mm A", "2021-09-13 00:05:00"],
    ["2021-09-13 12:05 pm", "YYYY-MM-DD hh:mm A", "2021-09-13 12:05:00"],
    ["2021-09-13 9:05", "YYYY-MM-DD h:mm", "2021-09-13 09:05:00"],
    ["2021-09-13 12:05", "YYYY-MM-DD h:mm", "2021-09-13 12:05:00"],
    ["13 at 9:05", "D[ at ]H:mm", "2022-05-13 09:05:00"],
    ["2021 09", "YYYY[  ]MM", "2021-09-01 00:00:00"],
  ])("reads %s in %s", (text, format, value) => {
    expect(read(text, format)).toBe(value);
  });

  test("reads the names of a locale written with an underscore", () => {
    expect(read("13 setembro 2021", "D MMMM YYYY", "pt_BR")).toBe("2021-09-13 00:00:00");
  });

  test("reads a name in capitals as its language writes them", () => {
    expect(read("13 KASIM 2021", "D MMMM YYYY", "tr")).toBe("2021-11-13 00:00:00");
  });

  test("reads AM and PM in a language that has its own day periods", () => {
    expect(read("2021-09-13 9:05 AM", "YYYY-MM-DD h:mm A", "ja")).toBe("2021-09-13 09:05:00");
    expect(read("2021-09-13 9:05 PM", "YYYY-MM-DD h:mm A", "ja")).toBe("2021-09-13 21:05:00");
  });

  test("fills in what the format does not hold from today", () => {
    expect(read("2021", "YYYY")).toBe("2021-01-01 00:00:00");
    expect(read("September", "MMMM")).toBe("2022-09-01 00:00:00");
    expect(read("13", "D")).toBe("2022-05-13 00:00:00");
    expect(read("12:30", "HH:mm")).toBe("2022-05-17 12:30:00");
  });

  test.each([
    ["", "MM/DD/YYYY"],
    ["09/13", "MM/DD/YYYY"],
    ["09/13/2021 noon", "MM/DD/YYYY"],
    ["09-13-2021", "MM/DD/YYYY"],
    ["13/09/2021", "MM/DD/YYYY"],
    ["02/30/2021", "MM/DD/YYYY"],
    ["02/29/2021", "MM/DD/YYYY"],
    ["00/13/2021", "MM/DD/YYYY"],
    ["09/00/2021", "MM/DD/YYYY"],
    ["Septembre 13", "MMMM D"],
    ["24:00", "HH:mm"],
    ["12:60", "HH:mm"],
    ["12:30:60", "HH:mm:ss"],
    ["13:00 PM", "hh:mm A"],
    ["0:30 AM", "h:mm A"],
    ["38 2021", "W YYYY"],
  ])("refuses %s in %s", (text, format) => {
    expect(read(text, format)).toBeNull();
  });

  test("reads back what the same format wrote, in every language it is tried in", async (context) => {
    await assertProperty(
      context,
      fc.property(
        fc.date({
          min: new Date(Date.UTC(1000, 0, 1)),
          max: new Date(Date.UTC(9999, 11, 31)),
          noInvalidDate: true,
        }),
        fc.constantFrom(...formatsThatHoldADate),
        fc.constantFrom(...locales),
        (date, format, locale) => {
          const value = date.toISOString().slice(0, 19);
          const text = formatDateTime(platformTemporal().PlainDateTime.from(value), {
            format,
            locale,
          });

          expect(read(text, format, locale)).toBe(value.replace("T", " "));
        },
      ),
      { numRuns: 500 },
    );
  });
});
