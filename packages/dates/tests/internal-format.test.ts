import { execFileSync } from "node:child_process";
import { join } from "node:path";
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { formatDateTime } from "#/src/internal-format.ts";
import { platformTemporal } from "#/src/internal-temporal.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

function written(text: string, format: string, locale = "en"): string {
  return formatDateTime(platformTemporal().PlainDateTime.from(text), { format, locale });
}

const dayInMilliseconds = 86_400_000;

const monthsInEnglish = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const daysInEnglish = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function isoWeekOf(date: Date): { year: number; week: number } {
  const daysAfterMonday = (date.getUTCDay() + 6) % 7;
  const thursday = new Date(date.getTime() + (3 - daysAfterMonday) * dayInMilliseconds);
  const year = thursday.getUTCFullYear();
  const dayOfTheYear = Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / dayInMilliseconds);
  return { year, week: Math.floor(dayOfTheYear / 7) + 1 };
}

function writtenByDate(date: Date): Record<string, string> {
  const two = (value: number) => String(value).padStart(2, "0");
  const hour = date.getUTCHours();
  const hourOfTwelve = hour % 12 === 0 ? 12 : hour % 12;
  const hourOfTwentyFour = hour === 0 ? 24 : hour;
  const month = monthsInEnglish[date.getUTCMonth()];
  const weekday = daysInEnglish[date.getUTCDay()];
  const week = isoWeekOf(date);
  return {
    YYYY: String(date.getUTCFullYear()),
    YY: String(date.getUTCFullYear()).slice(-2),
    MMMM: month,
    MMM: month.slice(0, 3),
    MM: two(date.getUTCMonth() + 1),
    M: String(date.getUTCMonth() + 1),
    DD: two(date.getUTCDate()),
    D: String(date.getUTCDate()),
    dddd: weekday,
    ddd: weekday.slice(0, 3),
    dd: weekday.slice(0, 2),
    d: String(date.getUTCDay()),
    HH: two(hour),
    H: String(hour),
    hh: two(hourOfTwelve),
    h: String(hourOfTwelve),
    kk: two(hourOfTwentyFour),
    k: String(hourOfTwentyFour),
    mm: two(date.getUTCMinutes()),
    m: String(date.getUTCMinutes()),
    ss: two(date.getUTCSeconds()),
    s: String(date.getUTCSeconds()),
    SSS: String(date.getUTCMilliseconds()).padStart(3, "0"),
    A: hour < 12 ? "AM" : "PM",
    a: hour < 12 ? "am" : "pm",
    Q: String(Math.floor(date.getUTCMonth() / 3) + 1),
    GGGG: String(week.year),
    WW: two(week.week),
    W: String(week.week),
  };
}

onEveryTemporal(() => {
  test("every token agrees with arithmetic on a UTC Date", async (context) => {
    await assertProperty(
      context,
      fc.property(
        fc.date({
          min: new Date(Date.UTC(1000, 0, 1)),
          max: new Date(Date.UTC(9999, 11, 31)),
          noInvalidDate: true,
        }),
        (date) => {
          const expected = writtenByDate(date);
          const tokens = Object.keys(expected);

          expect(written(date.toISOString().slice(0, -1), tokens.join(" | "))).toBe(
            Object.values(expected).join(" | "),
          );
        },
      ),
    );
  });

  test("writes the ISO week of a year before 100", () => {
    expect(written("0049-07-01", "W GGGG")).toBe("26 49");
  });

  test("Do writes the English ordinal, and the plain day in another language", () => {
    const days = [1, 2, 3, 4, 10, 11, 12, 13, 14, 21, 22, 23, 24, 30, 31];

    expect(
      days
        .map((day) => written(`2021-08-${String(day).padStart(2, "0")}`, "Do", "en-GB"))
        .join(" "),
    ).toBe("1st 2nd 3rd 4th 10th 11th 12th 13th 14th 21st 22nd 23rd 24th 30th 31st");
    expect(written("2021-08-01", "Do", "en")).toBe("1st");
    expect(written("2021-08-01", "Do", "de")).toBe("1");
    expect(written("2021-08-01", "Do", "men")).toBe("1");
  });

  test("a time zone token writes nothing, since a value has no zone", () => {
    expect(written("2021-09-13", "[<]Z ZZ z zzz[>]")).toBe("<   >");
  });

  test("text in brackets and letters that are no token stay as they are", () => {
    expect(written("2021-09-13", "[Year] YYYY, [Q]Q 🎉 n")).toBe("Year 2021, Q3 🎉 n");
  });

  test("a month beside a day takes the form its language uses there", () => {
    expect(written("2021-09-13", "D MMMM YYYY", "ru")).toBe("13 сентября 2021");
    expect(written("2021-09-13", "Do MMMM YYYY", "ru")).toBe("13 сентября 2021");
    expect(written("2021-09-13", "MMMM YYYY", "ru")).toBe("сентябрь 2021");
  });

  test("a month that Intl writes as a number beside a day keeps its name", () => {
    expect(written("2021-09-13", "YYYY MMMM D", "ja")).toBe("2021 9月 13");
    expect(written("2021-09-13", "YYYY MMM D", "cs")).toBe("2021 zář 13");
    expect(written("2021-09-13", "MMM", "bg")).toBe("септември");
  });

  test("two letters of a weekday tell every day apart", () => {
    const week = Array.from({ length: 7 }, (_, day) => `2021-09-${String(12 + day)}`);
    const weekdaysIn = (locale: string) => week.map((date) => written(date, "dd", locale));

    expect(weekdaysIn("ja")).toEqual(["日", "月", "火", "水", "木", "金", "土"]);
    expect(weekdaysIn("vi")).toEqual(["CN", "T2", "T3", "T4", "T5", "T6", "T7"]);
    expect(weekdaysIn("id")).toEqual(["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]);
  });

  test("the day period is AM and PM in Latin script and the locale's own elsewhere", () => {
    expect(written("2021-09-13T09:00", "A a", "es")).toBe("AM am");
    expect(written("2021-09-13T21:00", "A", "ja")).toBe("午後");
    expect(written("2021-09-13T09:00", "A", "mni")).toBe("AM");
  });
});

test("a language Intl does not know is written in English, whatever language the machine has", () => {
  const script = `
    const { getFormattedDate } = await import("#/src/get-formatted-date.ts");
    const input = { type: "default", date: "2021-09-13", format: "dddd MMMM", labelSeparator: "–" };
    process.stdout.write([undefined, "tlh"].map((locale) => getFormattedDate({ ...input, locale: locale ?? Intl.DateTimeFormat().resolvedOptions().locale })).join(", "));
  `;

  expect(
    execFileSync(process.execPath, ["--input-type=module", "--eval", script], {
      cwd: join(import.meta.dirname, ".."),
      encoding: "utf8",
      env: { ...process.env, LC_ALL: "de_DE.UTF-8" },
    }),
  ).toBe("Montag September, Monday September");
});
