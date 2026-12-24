import { render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type { LibraryExports } from "#/spec/library.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const { Day } = await builtLibraries<LibraryExports>();

type Written = `${number}-${number}-${number}`;

function clockIn(zone: string, start: string) {
  vi.setSystemTime(Temporal.ZonedDateTime.from(`${start}[${zone}]`).epochMilliseconds);
  const zoned = () => Temporal.Instant.fromEpochMilliseconds(Date.now()).toZonedDateTimeISO(zone);
  vi.spyOn(Temporal.Now, "zonedDateTimeISO").mockImplementation(zoned);
  vi.spyOn(Temporal.Now, "plainDateISO").mockImplementation(() => zoned().toPlainDate());
}

function mounted(dates: readonly Written[], late?: Written) {
  const host = document.createElement("div");
  document.body.append(host);
  const [shown, setShown] = createSignal(false);
  const dispose = render(
    () => (
      <>
        {dates.map((date) => (
          <Day date={date} title={date} />
        ))}
        <Show when={shown() && late}>{(date) => <Day date={date()} title={date()} />}</Show>
      </>
    ),
    host,
  );
  flush();
  const marked = (attribute: string) => {
    flush();
    return [...host.querySelectorAll<HTMLElement>(`[${attribute}]`)].map(({ title }) => title);
  };
  return {
    today: () => ({ data: marked("data-today"), aria: marked('aria-current="date"') }),
    mountTheLateOne: () => {
      setShown(true);
      flush();
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

const only = (date: Written) => ({ data: [date], aria: [date] });

const minutes = (count: number) => count * 60_000;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test.for([
  ["a day of 24 hours", "Asia/Tokyo", "2026-02-14", "2026-02-15", "2026-02-16", 24],
  ["a day of 23 hours", "America/New_York", "2026-03-08", "2026-03-09", "2026-03-10", 23],
  ["a day of 25 hours", "America/New_York", "2026-11-01", "2026-11-02", "2026-11-03", 25],
  [
    "a day before one that starts at 01:00",
    "Africa/Cairo",
    "2026-04-23",
    "2026-04-24",
    "2026-04-25",
    24,
  ],
] as const)(
  "the mark of today moves to the next Day when the local day changes, after %s",
  ([, zone, first, second, third, hours]) => {
    clockIn(zone, `${first}T00:00:00`);
    using days = mounted([first, second, third]);
    expect(days.today(), "at the start").toEqual(only(first));

    vi.advanceTimersByTime(minutes(hours * 60) - 1);
    expect(days.today(), "just before the change").toEqual(only(first));
    vi.advanceTimersByTime(1);
    expect(days.today(), "at the change").toEqual(only(second));
    vi.advanceTimersByTime(minutes(25 * 60));
    expect(days.today(), "a day later").toEqual(only(third));
  },
);

test("a timer that fires before midnight waits again, and one that fires days late reads the day it is", () => {
  clockIn("Asia/Tokyo", "2026-02-14T23:00:00");
  using days = mounted(["2026-02-14", "2026-02-15", "2026-02-18"]);

  vi.setSystemTime(Date.now() - minutes(10));
  vi.advanceTimersByTime(minutes(60));
  expect(days.today(), "ten minutes early").toEqual(only("2026-02-14"));
  vi.advanceTimersByTime(minutes(10));
  expect(days.today(), "at midnight").toEqual(only("2026-02-15"));

  vi.setSystemTime(Date.now() + minutes(2 * 24 * 60));
  vi.advanceTimersByTime(minutes(24 * 60));
  expect(days.today(), "two days late").toEqual(only("2026-02-18"));
});

test("a Day mounted on a new day that no timer has told yet moves the mark of every Day at once", () => {
  clockIn("Asia/Tokyo", "2026-02-14T23:00:00");
  using days = mounted(["2026-02-14", "2026-02-16"], "2026-02-15");

  vi.setSystemTime(Date.now() + minutes(2 * 60));
  days.mountTheLateOne();

  expect(days.today()).toEqual(only("2026-02-15"));
});

test("every Day shares one timer, which goes with the last of them", () => {
  clockIn("Asia/Tokyo", "2026-02-14T12:00:00");
  const before = vi.getTimerCount();
  const one = mounted(["2026-02-14", "2026-02-15"]);
  const other = mounted(["2026-02-14"]);
  expect(vi.getTimerCount() - before, "two calendars").toBe(1);

  one[Symbol.dispose]();
  expect(vi.getTimerCount() - before, "one left").toBe(1);
  other[Symbol.dispose]();
  expect(vi.getTimerCount() - before, "none left").toBe(0);

  using days = mounted(["2026-02-14", "2026-02-15"]);
  vi.advanceTimersByTime(minutes(12 * 60));
  expect(days.today(), "mounted again").toEqual(only("2026-02-15"));
});
