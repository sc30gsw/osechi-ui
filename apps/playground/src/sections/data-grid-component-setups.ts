import type { DataGridSize } from "@osechi/data-grid";

export type Person = { id: string; name: string; city: string; balance: number };

export const dataGridComponentId = "grid-of-people";

export const dataGridComponentNames = {
  people: "People",
  pay: "Pay Person 3",
  size: "Row size",
  striped: "Striped",
  columnBorders: "Lines between the columns",
  pressed: "Pressed",
  invoices: "Invoices",
  plain: "No lines and the browser's own scrollbars",
  touched: "Touched",
  choice: "Choice of invoices",
  selected: "Selected",
  oneRow: "One row at most",
  pages: "People in pages",
  pageSize: "Rows on a page",
  previousPage: "Previous page",
  nextPage: "Next page",
  page: "Page",
  hire: "Add a person",
} as const;

export const peopleCounts = ["0", "4", "1000"] as const;

export const pageSizes = [5, 10] as const;

export const gridSizes = ["xs", "sm", "md", "lg", "xl"] as const satisfies readonly DataGridSize[];

const cities = ["Osaka", "Leeds", "Lagos", "Haifa", "Izmir"] as const;

export function peopleOf(count: number): Person[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `person-${index + 1}`,
    name: `Person ${index + 1}`,
    city: cities[index % cities.length] ?? cities[0],
    balance: (index * 37) % 900,
  }));
}

export type Invoice = { number: string; note: string; total: number };

export const invoices: readonly Invoice[] = [
  { number: "INV-1", note: "Two boxes of bolts and a box of nuts", total: 118 },
  { number: "INV-2", note: "Paint", total: 41 },
  { number: "INV-3", note: "Late", total: 7 },
];
