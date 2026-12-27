import type { MonthsListProps } from "@osechi/dates";

export const dateListsSectionId = "months-quarters-and-years";

export const dateListNames = {
  MonthsList: "Months of the page",
  QuartersList: "Quarters of the page",
  YearsList: "Years of the page",
  own: "Quarters in the page's own style",
  settings: "Settings of the three lists",
  later: "Ten years later",
  japanese: "In Japanese",
  longLabels: "Long labels",
} as const;

export const dateLists = [
  { component: "MonthsList", picked: "Mar", pickedDate: "2026-03-01" },
  { component: "QuartersList", picked: "Q3", pickedDate: "2026-07-01" },
  { component: "YearsList", picked: "2024", pickedDate: "2024-01-01" },
] as const;

export const longLabels = {
  MonthsList: { format: "MMMM", picked: "March" },
  QuartersList: { format: "[Quarter] Q", picked: "Quarter 3" },
  YearsList: { format: "[Year] YYYY", picked: "Year 2024" },
} as const;

export const shownPage = "2026-01-15";

export type DateListSettings = Pick<
  MonthsListProps,
  "size" | "fullWidth" | "withCellSpacing" | "minDate" | "maxDate"
>;

export const dateListSettings: readonly {
  readonly name: string;
  readonly given: DateListSettings;
}[] = [
  { name: "size lg", given: { size: "lg" } },
  { name: "fullWidth", given: { fullWidth: true } },
  { name: "no withCellSpacing", given: { withCellSpacing: false } },
];

export const dateListBounds = {
  name: "minDate and maxDate",
  given: { minDate: "2024-05-20", maxDate: "2026-08-20" },
  disabled: {
    MonthsList: ["Sep", "Oct", "Nov", "Dec"],
    QuartersList: ["Q4"],
    YearsList: ["2020", "2021", "2022", "2023", "2027", "2028", "2029"],
  },
} as const;
