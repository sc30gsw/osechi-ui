import { expect, test } from "vite-plus/test";
import { getFormattedDate } from "#/src/get-formatted-date.ts";
import { type DateFormatter, type DateFormatterInput } from "#/src/types.ts";
import { platformTemporal } from "#/src/internal-temporal.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

const picked = ["2021-09-13", "2021-10-08"];

function written(input: Partial<DateFormatterInput>): string {
  return getFormattedDate({
    type: "default",
    date: "2021-09-13",
    locale: "en",
    format: "MM/DD/YYYY",
    labelSeparator: "–",
    ...input,
  });
}

onEveryTemporal(() => {
  test("writes one date in the format", () => {
    expect(written({})).toBe("09/13/2021");
    expect(written({ date: new Date(2021, 8, 13) })).toBe("09/13/2021");
    expect(written({ date: null })).toBe("");
  });

  test("writes the ISO week of a date in another calendar", () => {
    const date = platformTemporal().PlainDate.from("2021-09-13").withCalendar("gregory");

    expect(written({ date, format: "W GGGG" })).toBe("37 2021");
  });

  test("joins many dates with a comma", () => {
    expect(written({ type: "multiple", date: picked })).toBe("09/13/2021, 10/08/2021");
    expect(written({ type: "multiple", date: [] })).toBe("");
  });

  test("puts the separator between the ends of a range", () => {
    expect(written({ type: "range", date: ["2021-09-13", "2021-10-08"] })).toBe(
      "09/13/2021 – 10/08/2021",
    );
    expect(written({ type: "range", date: ["2021-09-13", null] })).toBe("09/13/2021 – ");
    expect(written({ type: "range", date: [null, null] })).toBe("");
  });

  test("writes the names of the locale", () => {
    expect(written({ locale: "ru", format: "DD MMMM YYYY" })).toBe("13 сентября 2021");
  });

  test("leaves the text to a formatter", () => {
    const formatter: DateFormatter = ({ date, type }) => `${type}: ${String(date)}`;

    expect(
      getFormattedDate({
        type: "multiple",
        date: picked,
        locale: "en",
        format: "MM/DD/YYYY",
        labelSeparator: "–",
        formatter,
      }),
    ).toBe("multiple: 2021-09-13,2021-10-08");
  });

  test("gives a formatter the fields its input type declares and no other", () => {
    const input = {
      type: "default",
      date: "2021-09-13",
      locale: "en",
      format: "YYYY",
      labelSeparator: "–",
    } as const;

    expect(
      getFormattedDate({ ...input, formatter: (given) => Object.keys(given).sort().join() }),
    ).toBe(Object.keys(input).sort().join());
  });
});
