import type { DateValue } from "@osechi/dates";

export const levelGroupsSectionId = "calendar-levels-in-columns";

export const levelGroupNames = {
  months: "Two months of one date",
  others: "Every group under each setting",
  own: "Two levels of the page's own",
  declines: "Two months that never turn",
  chosen: "Chosen day of the two months",
} as const;

export const firstDate = "2026-03-14";

type GroupSettings = {
  readonly size?: string;
  readonly fullWidth?: boolean;
  readonly withCellSpacing?: boolean;
  readonly numberOfColumns?: number;
  readonly minDate?: DateValue;
  readonly maxDate?: DateValue;
};

export const levelGroupSettings: readonly {
  readonly name: string;
  readonly given: GroupSettings;
}[] = [
  { name: "size lg", given: { size: "lg" } },
  { name: "fullWidth", given: { fullWidth: true } },
  { name: "withCellSpacing off", given: { withCellSpacing: false } },
  { name: "three columns", given: { numberOfColumns: 3 } },
  { name: "minDate and maxDate", given: { minDate: "2026-03-10", maxDate: "2026-03-25" } },
];
