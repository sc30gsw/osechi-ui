import type { TimeGridProps } from "@osechi/dates";

export const timeGridSectionId = "a-time-of-the-day";

export const timeGridTimes = {
  start: "10:00",
  end: "13:30",
  interval: "00:30",
  first: "10:00",
  second: "10:30",
  third: "11:00",
  last: "13:30",
  kept: "11:30:00",
  atFirst: "10:30:00",
} as const;

export const timeGridNames = {
  own: "A time the grid keeps",
  held: "A time the app keeps",
  settings: "One grid under each setting",
  shown: "The kept time",
  nothing: "nothing yet",
} as const;

export const timeGridTheme = { radius: "xs", rootClass: "themed-time-grid" } as const;

export const timeGridSettings: readonly {
  readonly name: string;
  readonly given: Partial<TimeGridProps>;
  readonly of: "first" | "last";
  readonly changes: string;
}[] = [
  { name: "disabled", given: { disabled: true }, of: "first", changes: "opacity" },
  { name: "minTime 11:00", given: { minTime: "11:00" }, of: "first", changes: "opacity" },
  { name: "maxTime 11:00", given: { maxTime: "11:00" }, of: "last", changes: "opacity" },
  { name: "disableTime 10:00", given: { disableTime: ["10:00"] }, of: "first", changes: "opacity" },
  { name: "size xl", given: { size: "xl" }, of: "first", changes: "font-size" },
  { name: "radius xs", given: { radius: "xs" }, of: "first", changes: "border-top-left-radius" },
  { name: "two columns", given: { simpleGridProps: { cols: 2 } }, of: "first", changes: "width" },
  { name: "format 12h", given: { format: "12h" }, of: "last", changes: "text" },
  { name: "withSeconds", given: { withSeconds: true }, of: "first", changes: "text" },
  {
    name: "amPmLabels",
    given: { format: "12h", amPmLabels: { am: "a.m.", pm: "p.m." } },
    of: "last",
    changes: "text",
  },
  {
    name: "getControlProps",
    given: { getControlProps: () => ({ style: { "letter-spacing": "2px" } }) },
    of: "first",
    changes: "letter-spacing",
  },
];
