import { afterEach, expect, test, vi } from "vite-plus/test";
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

afterEach(() => {
  vi.unstubAllEnvs();
});

onEveryTemporal(() => {
  test("writes one date in the format", () => {
    expect(written({})).toBe("09/13/2021");
    expect(written({ date: new Date(2021, 8, 13) })).toBe("09/13/2021");
    expect(written({ date: null })).toBe("");
    expect(written({ date: "tomorrow" })).toBe("Invalid Date");
  });

  test("reads a fraction of a second whatever number of digits it has", () => {
    expect(written({ date: "2021-09-13 12:30:55.5", format: "SSS" })).toBe("500");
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
    expect(written({ type: "range", date: ["2021-09-13"] })).toBe("09/13/2021 – ");
    expect(written({ type: "range", date: [null, null] })).toBe("");
  });

  test("keeps the end of a range whose start is written as nothing", () => {
    expect(written({ type: "range", date: ["2021-09-13", "2021-10-08"], format: "Z" })).toBe(" – ");
  });

  test("writes the names of the locale", () => {
    expect(written({ locale: "ru", format: "DD MMMM YYYY" })).toBe("13 сентября 2021");
  });

  test("reads a locale written with an underscore", () => {
    expect(written({ locale: "pt_BR", format: "D MMMM" })).toBe("13 setembro");
    expect(written({ locale: "en_US", format: "Do" })).toBe("13th");
  });

  test.for(["pt-", "e", "not a tag", "", "xx"])("writes English for the locale %o", (locale) => {
    expect(written({ locale, format: "D MMMM" })).toBe("13 September");
  });

  test.each([
    ["America/New_York", "1980-02-18", "319698000 319698000000"],
    ["America/New_York", "2026-03-08 02:30:00", "1772955000 1772955000000"],
    ["America/New_York", new Date(Date.UTC(2026, 10, 1, 6, 30)), "1793511000 1793511000000"],
    ["Asia/Tokyo", "1980-02-18", "319647600 319647600000"],
    ["Asia/Tokyo", "0049-07-01T09:00", "-60605194739 -60605194739000"],
    ["Asia/Tokyo", new Date(8.64e15), "8640000000000 8640000000000000"],
    ["America/New_York", new Date(-8.64e15), "-8640000000000 -8640000000000000"],
    ["Asia/Tokyo", "-271821-04-20", "Invalid Date Invalid Date"],
  ])("counts the Unix time in %s of %s from its local time", (zone, date, unixTime) => {
    vi.stubEnv("TZ", zone);

    expect(written({ date, format: "X x" })).toBe(unixTime);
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
