import type { DayProps } from "@osechi/dates";

export const daySectionId = "one-day-at-a-time";

export const dayDates = {
  chosen: "2026-01-14",
  shown: "2026-01-15",
  own: "2026-01-16",
  themed: "2026-01-17",
  marked: "2026-01-18",
  tried: "2026-01-19",
} as const;

export const dayNames = {
  chosen: "14",
  own: "16",
  themed: "17",
  marked: "18!",
  rightToLeft: "Range from right to left",
  settings: "One day under each setting",
  today: "Go to today",
} as const;

export const dayTheme = { size: "lg", rootClass: "themed-day" } as const;

export const daySettings: readonly {
  readonly name: string;
  readonly given: Partial<DayProps>;
  readonly changes: string;
}[] = [
  { name: "inRange", given: { inRange: true }, changes: "background-color" },
  {
    name: "firstInRange",
    given: { inRange: true, firstInRange: true },
    changes: "border-top-right-radius",
  },
  {
    name: "lastInRange",
    given: { inRange: true, lastInRange: true },
    changes: "border-top-left-radius",
  },
  { name: "weekend", given: { weekend: true }, changes: "color" },
  { name: "outside", given: { outside: true }, changes: "color" },
  { name: "disabled", given: { disabled: true }, changes: "opacity" },
  { name: "static", given: { static: true }, changes: "cursor" },
  { name: "size lg", given: { size: "lg" }, changes: "width" },
  { name: "fullWidth", given: { fullWidth: true }, changes: "width" },
  { name: "highlightToday", given: { highlightToday: true }, changes: "background-color" },
  { name: "hidden", given: { hidden: true }, changes: "display" },
];
