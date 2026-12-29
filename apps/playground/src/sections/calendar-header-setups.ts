import type { CalendarHeaderProps } from "@osechi/dates";

export const calendarHeaderSectionId = "one-calendar-page-to-turn";

export const calendarHeaderNames = {
  turned: "A year to turn",
  own: "A header in the page's own style",
  rightToLeft: "A header from right to left",
  settings: "One header under each setting",
} as const;

export const calendarHeaderSettings: readonly {
  readonly name: string;
  readonly given: Partial<CalendarHeaderProps>;
  readonly changes: "attributes" | "controls" | "sizes";
}[] = [
  { name: "withPrevious off", given: { withPrevious: false }, changes: "controls" },
  { name: "withNext off", given: { withNext: false }, changes: "controls" },
  {
    name: "level first",
    given: { headerControlsOrder: ["level", "previous", "next"] },
    changes: "controls",
  },
  { name: "hasNextLevel off", given: { hasNextLevel: false }, changes: "attributes" },
  { name: "previousDisabled", given: { previousDisabled: true }, changes: "attributes" },
  { name: "nextDisabled", given: { nextDisabled: true }, changes: "attributes" },
  {
    name: "own names",
    given: { previousLabel: "Earlier", nextLabel: "Later", levelControlAriaLabel: "Change month" },
    changes: "attributes",
  },
  { name: "own icons", given: { previousIcon: "«", nextIcon: "»" }, changes: "controls" },
  { name: "size lg", given: { size: "lg" }, changes: "sizes" },
  { name: "fullWidth", given: { fullWidth: true }, changes: "sizes" },
];
