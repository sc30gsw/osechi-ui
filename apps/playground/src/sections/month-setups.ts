import type { DatesProviderSettings, MonthProps } from "@osechi/dates";

export const monthSectionId = "one-month-of-days";

export const monthShown = "2026-01-15";

export const monthNames = {
  provider: "Settings above the month",
  month: "Settings of the month",
} as const;

export const plainMonth = {
  weekday: "Mo",
  firstDay: "29 December 2025",
  days: 42,
  disabled: 0,
  weekNumbers: "",
  tag: "button",
  text: "29",
  side: 36,
  padding: "0.5px",
  weekend: 9,
  tabStop: "29 December 2025",
} as const;

type MonthShown = {
  readonly [Fact in keyof typeof plainMonth]: (typeof plainMonth)[Fact] extends number
    ? number
    : string;
};

export const aboveMonthSettings: readonly {
  readonly name: string;
  readonly given: DatesProviderSettings;
  readonly shows: Partial<MonthShown>;
}[] = [
  {
    name: "locale ja",
    given: { locale: "ja" },
    shows: { weekday: "月", firstDay: "29 12月 2025", tabStop: "29 12月 2025" },
  },
  {
    name: "firstDayOfWeek 0",
    given: { firstDayOfWeek: 0 },
    shows: {
      weekday: "Su",
      firstDay: "28 December 2025",
      text: "28",
      tabStop: "28 December 2025",
    },
  },
  { name: "consistentWeeks false", given: { consistentWeeks: false }, shows: { days: 35 } },
];

export const monthSettings: readonly {
  readonly name: string;
  readonly given: Partial<MonthProps>;
  readonly shows: Partial<MonthShown>;
}[] = [
  {
    name: "hideOutsideDates",
    given: { hideOutsideDates: true },
    shows: { days: 31, firstDay: "1 January 2026", text: "1", tabStop: "1 January 2026" },
  },
  { name: "hideWeekdays", given: { hideWeekdays: true }, shows: { weekday: "" } },
  {
    name: "withWeekNumbers",
    given: { withWeekNumbers: true },
    shows: { weekday: "#", weekNumbers: "1 2 3 4 5 6" },
  },
  {
    name: "minDate",
    given: { minDate: "2026-01-08" },
    shows: { disabled: 10, weekend: 7, tabStop: "8 January 2026" },
  },
  { name: "maxDate", given: { maxDate: "2026-01-23" }, shows: { disabled: 16, weekend: 6 } },
  {
    name: "excludeDate",
    given: { excludeDate: (date) => Temporal.PlainDate.from(date).dayOfWeek === 7 },
    shows: { disabled: 6, weekend: 5 },
  },
  { name: "static", given: { static: true }, shows: { tag: "div", tabStop: "" } },
  {
    name: "renderDay",
    given: { renderDay: (date) => `${date.slice(-2)}.` },
    shows: { text: "29." },
  },
  {
    name: "weekdayFormat",
    given: { weekdayFormat: "dddd" },
    shows: { weekday: "Monday" },
  },
  {
    name: "weekendDays",
    given: { weekendDays: [5] },
    shows: { weekend: 5 },
  },
  {
    name: "getDayAriaLabel",
    given: { getDayAriaLabel: (date) => `Choose ${date}` },
    shows: { firstDay: "Choose 2025-12-29", tabStop: "Choose 2025-12-29" },
  },
  {
    name: "no withCellSpacing",
    given: { withCellSpacing: false },
    shows: { padding: "0px" },
  },
  { name: "size lg", given: { size: "lg" }, shows: { side: 48 } },
  { name: "fullWidth", given: { fullWidth: true }, shows: { side: 79 } },
];
