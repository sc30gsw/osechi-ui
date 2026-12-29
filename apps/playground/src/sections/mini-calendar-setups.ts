import type { MiniCalendarProps } from "@osechi/dates";

export const miniCalendarSectionId = "a-few-days-in-a-row";

export const miniCalendarDates = {
  first: "2026-02-26",
  chosen: "2026-02-27",
  other: "2026-03-02",
} as const;

export const miniCalendarNames = {
  chosen: "Days the app lets one choose",
  limited: "Days within two limits",
  rightToLeft: "Days from right to left",
  today: "Days from today",
  past: "Days up to the present moment",
  held: "Three days whose first day the app keeps",
  settings: "One row of days under each setting",
} as const;

export const miniCalendarSettings: readonly {
  readonly name: string;
  readonly given: Partial<MiniCalendarProps>;
  readonly of: "previous" | "day" | "next" | "row";
  readonly changes: string;
}[] = [
  { name: "size xl", given: { size: "xl" }, of: "day", changes: "font-size" },
  { name: "three days", given: { numberOfDays: 3 }, of: "row", changes: "text" },
  { name: "full months", given: { monthLabelFormat: "MMMM" }, of: "day", changes: "text" },
  { name: "Japanese", given: { locale: "ja" }, of: "day", changes: "text" },
  {
    name: "a chosen day",
    given: { value: miniCalendarDates.first },
    of: "day",
    changes: "background-color",
  },
  {
    name: "a first date",
    given: { minDate: miniCalendarDates.other },
    of: "day",
    changes: "opacity",
  },
  {
    name: "a last date",
    given: { maxDate: miniCalendarDates.other },
    of: "next",
    changes: "opacity",
  },
  {
    name: "own day props",
    given: { getDayProps: () => ({ style: { "letter-spacing": "2px" } }) },
    of: "day",
    changes: "letter-spacing",
  },
  {
    name: "own names of the days",
    given: {
      getDayAriaLabel: (date) =>
        Temporal.PlainDate.from(date).toLocaleString("en", {
          weekday: "long",
          month: "short",
          day: "numeric",
        }),
    },
    of: "day",
    changes: "aria-label",
  },
  {
    name: "own previous button",
    given: { previousControlProps: { "aria-label": "Earlier", children: "«" } },
    of: "previous",
    changes: "text",
  },
  {
    name: "own next button",
    given: { nextControlProps: { "aria-label": "Later", children: "»" } },
    of: "next",
    changes: "text",
  },
];
