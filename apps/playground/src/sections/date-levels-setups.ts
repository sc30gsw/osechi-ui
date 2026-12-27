import type { DateValue } from "@osechi/dates";

export const dateLevelsSectionId = "calendar-levels-to-browse";

export const dateLevelNames = {
  browsed: "A date to browse to",
  quarters: "A year of quarters",
  own: "A year in the page's own style",
  settings: "Every level under each setting",
  japanese: "In Japanese",
  chosen: "Chosen day",
  longLabels: "Long labels",
} as const;

export const firstDate = "2026-03-14";

export const longLabels = {
  month: { label: "[Month] M, YYYY", shows: ["Month 3, 2026"] },
  year: {
    label: "[Year] YYYY",
    list: "MMMM",
    shows: ["Year 2026", "January"],
  },
  quarter: {
    label: "[Quarters of] YYYY",
    list: "[Quarter] Q",
    shows: ["Quarters of 2026", "Quarter 1"],
  },
  decade: {
    label: "[Year] YYYY",
    list: "[In] YYYY",
    shows: ["Year 2020 – Year 2029", "In 2020"],
  },
} as const;

type LevelSettings = {
  readonly size?: string;
  readonly fullWidth?: boolean;
  readonly withCellSpacing?: boolean;
  readonly withPrevious?: boolean;
  readonly previousDisabled?: boolean;
  readonly nextDisabled?: boolean;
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
  {
    name: "previousDisabled and nextDisabled",
    given: { previousDisabled: true, nextDisabled: true },
  },
  { name: "minDate and maxDate", given: { minDate: "2026-03-10", maxDate: "2026-03-25" } },
];
