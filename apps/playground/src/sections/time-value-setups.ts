import type { TimeValueProps } from "@osechi/dates";

export const timeValueSectionId = "a-time-as-text";

export const timeValueNames = {
  written: "The time as text",
  settings: "How it is written",
} as const;

export const timeValueAtFirst = { value: "18:30:15", written: "18:30" } as const;

export const timeValueSettings = [
  { name: "12-hour clock", given: { format: "12h" }, written: "6:30 PM" },
  {
    name: "Day periods in Japanese",
    given: { format: "12h", amPmLabels: { am: "午前", pm: "午後" } },
    written: "6:30 午後",
  },
  { name: "Seconds", given: { withSeconds: true }, written: "18:30:15" },
  { name: "A Date", given: { value: new Date(2026, 0, 2, 9, 5) }, written: "09:05" },
] as const satisfies readonly {
  readonly name: string;
  readonly given: Partial<TimeValueProps>;
  readonly written: string;
}[];
