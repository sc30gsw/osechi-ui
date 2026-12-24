import type { DateValue } from "@osechi/dates";

export const dateLevelsSectionId = "calendar-levels-to-browse";

export const dateLevelNames = {
  browsed: "A date to browse to",
  quarters: "A year of quarters",
  own: "A year in the page's own style",
  settings: "Every level under each setting",
  japanese: "In Japanese",
  chosen: "Chosen day",
} as const;

export const firstDate = "2026-03-14";

type LevelSettings = {
  readonly size?: string;
  readonly fullWidth?: boolean;
  readonly withCellSpacing?: boolean;
  readonly withPrevious?: boolean;
  readonly minDate?: DateValue;
  readonly maxDate?: DateValue;
};

export const dateLevelSettings: readonly {
  readonly name: string;
  readonly given: LevelSettings;
}[] = [
  { name: "size lg", given: { size: "lg" } },
  { name: "fullWidth", given: { fullWidth: true } },
  { name: "withCellSpacing off", given: { withCellSpacing: false } },
  { name: "withPrevious off", given: { withPrevious: false } },
  { name: "minDate and maxDate", given: { minDate: "2026-03-10", maxDate: "2026-03-25" } },
];
