import type { DatesProviderSettings, WeekdaysRowProps } from "@osechi/dates";

export const weekdaysSectionId = "names-of-the-weekdays";

export const weekdaysNames = {
  provider: "Settings of the DatesProvider",
  row: "Settings of the WeekdaysRow",
} as const;

const english = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export const plainWeekdays = { names: english, fontSize: "12px", tag: "th" } as const;

type Shown = {
  readonly names: readonly string[];
  readonly fontSize: string;
  readonly tag: string;
};

export const providerSettings: readonly {
  readonly name: string;
  readonly given: DatesProviderSettings;
  readonly shows: Partial<Shown>;
}[] = [
  {
    name: "locale ja",
    given: { locale: "ja" },
    shows: { names: ["月", "火", "水", "木", "金", "土", "日"] },
  },
  {
    name: "firstDayOfWeek 0",
    given: { firstDayOfWeek: 0 },
    shows: { names: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] },
  },
];

export const rowSettings: readonly {
  readonly name: string;
  readonly given: Partial<WeekdaysRowProps>;
  readonly shows: Partial<Shown>;
}[] = [
  {
    name: "own locale fr",
    given: { locale: "fr" },
    shows: { names: ["lu", "ma", "me", "je", "ve", "sa", "di"] },
  },
  {
    name: "own firstDayOfWeek 6",
    given: { firstDayOfWeek: 6 },
    shows: { names: ["Sa", "Su", "Mo", "Tu", "We", "Th", "Fr"] },
  },
  {
    name: "weekdayFormat dddd",
    given: { weekdayFormat: "dddd" },
    shows: {
      names: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    },
  },
  {
    name: "withWeekNumbers",
    given: { withWeekNumbers: true },
    shows: { names: ["#", ...english] },
  },
  { name: "size lg", given: { size: "lg" }, shows: { fontSize: "16px" } },
  { name: "cellComponent td", given: { cellComponent: "td" }, shows: { tag: "td" } },
];
