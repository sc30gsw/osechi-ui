import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const { MonthsList, QuartersList, YearsList } = await builtLibraries<LibraryExports>();

function clockAt(start: string) {
  let now = Temporal.ZonedDateTime.from(`${start}[Asia/Tokyo]`);
  vi.spyOn(Temporal.Now, "zonedDateTimeISO").mockImplementation(() => now);
  return {
    pass: (duration: Temporal.DurationLike) => {
      const before = now.epochMilliseconds;
      now = now.add(duration);
      vi.advanceTimersByTime(now.epochMilliseconds - before);
    },
  };
}

function mounted(list: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(list, host);
  flush();
  const buttons = () => [...host.querySelectorAll("button")];
  return {
    buttons,
    tabStops: () => {
      flush();
      return buttons()
        .filter(({ tabIndex }) => tabIndex === 0)
        .map(({ textContent }) => textContent);
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test.for([
  ["month", "2026-01-31", () => <MonthsList year="2026-07-01" />, "Jan", "Feb"],
  ["quarter", "2026-03-31", () => <QuartersList year="2026-07-01" />, "Q1", "Q2"],
  ["year", "2026-12-31", () => <YearsList decade="2020-07-01" />, "2026", "2027"],
] as const)(
  "the tab stop moves to the new %s when the local day changes",
  ([, lastDay, list, before, after]) => {
    const clock = clockAt(`${lastDay}T23:59:59`);
    using shown = mounted(list);
    expect(shown.tabStops(), "the last second").toEqual([before]);

    clock.pass({ seconds: 1 });
    expect(shown.tabStops(), "midnight").toEqual([after]);
  },
);

test("a selection an app keeps in a signal moves the mark and the tab stop, and the focused button stays on the page", () => {
  clockAt("2026-05-15T12:00:00");
  const [chosen, setChosen] = createSignal("2026-03-01");
  using shown = mounted(() => (
    <MonthsList
      year="2026-01-01"
      getMonthControlProps={(date) => ({
        selected: date === chosen(),
        onClick: () => setChosen(date),
      })}
    />
  ));
  expect(shown.tabStops(), "at first").toEqual(["Mar"]);

  const august = shown.buttons()[7];
  august?.focus();
  august?.click();
  expect(shown.tabStops(), "after a click").toEqual(["Aug"]);
  expect(document.activeElement, "the focused button").toBe(august);
  expect(shown.buttons().filter(({ ariaPressed }) => ariaPressed === "true")).toEqual([august]);
});

test("a list calls the function of its controls once for each control, and an element it gives shows once", () => {
  clockAt("2026-05-15T12:00:00");
  const asked: string[] = [];
  using shown = mounted(() => (
    <QuartersList
      year="2026-01-01"
      getQuarterControlProps={(date) => {
        asked.push(date);
        return { children: <b>{date}</b> };
      }}
    />
  ));
  shown.tabStops();

  expect(asked).toEqual(["2026-01-01", "2026-04-01", "2026-07-01", "2026-10-01"]);
  expect(shown.buttons().map((button) => button.innerHTML)).toEqual(
    asked.map((date) => `<b>${date}</b>`),
  );
});
