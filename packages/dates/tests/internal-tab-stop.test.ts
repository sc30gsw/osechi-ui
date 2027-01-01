import { createRoot } from "solid-js";
import { expect, test } from "vite-plus/test";
import type { Period } from "#/src/internal-periods.ts";
import { createTabStop } from "#/src/internal-tab-stop.ts";
import type { DateStringValue } from "#/src/types.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

type Control = { readonly disabled?: unknown; readonly selected?: unknown };

type Page = {
  readonly dates: readonly DateStringValue[];
  readonly controls?: Readonly<Record<DateStringValue, Control>>;
  readonly today?: string;
  readonly period?: Period;
};

const days = ["2026-03-02", "2026-03-03", "2026-03-04"] as const;

const quarters = ["2026-01-01", "2026-04-01", "2026-07-01", "2026-10-01"] as const;

const everyOneDisabled = (dates: readonly DateStringValue[]) =>
  Object.fromEntries(dates.map((date) => [date, { disabled: true }]));

const tabStopOf = ({ dates, controls = {}, today, period = "day" }: Page) =>
  createRoot((dispose) => {
    const tabStop = createTabStop({
      dates: () => dates,
      controls: () => new Map(Object.entries(controls)),
      today: () => today,
      period: () => period,
    })();
    dispose();
    return tabStop;
  });

onEveryTemporal(() => {
  test.each<[string, Page, string | undefined]>([
    [
      "the selected date, before today",
      { dates: days, controls: { "2026-03-04": { selected: true } }, today: "2026-03-03" },
      "2026-03-04",
    ],
    ["today, before the first date", { dates: days, today: "2026-03-03" }, "2026-03-03"],
    ["the first date while today is not known", { dates: days }, "2026-03-02"],
    [
      "the first date that is not disabled",
      { dates: days, controls: { "2026-03-02": { disabled: true } } },
      "2026-03-03",
    ],
    [
      "the quarter today is in",
      { dates: quarters, today: "2026-08-20", period: "quarter" },
      "2026-07-01",
    ],
    [
      "today while every date is disabled",
      { dates: days, controls: everyOneDisabled(days), today: "2026-03-03" },
      "2026-03-03",
    ],
    [
      "no quarter while every one is disabled",
      {
        dates: quarters,
        controls: everyOneDisabled(quarters),
        today: "2026-08-20",
        period: "quarter",
      },
      undefined,
    ],
  ])("Tab goes to %s", (_, page, stop) => {
    expect(tabStopOf(page)).toBe(stop);
  });
});
