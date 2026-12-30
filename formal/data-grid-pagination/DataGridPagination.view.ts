import { numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

const where = "the DataGridPagination view";

export const title = "Which page a DataGrid shows as its rows and the size of a page change";

type Vars = { rows: TlaValue; size: TlaValue; page: TlaValue };

export function state({ rows, size, page }: Vars): string[] {
  const count = numberIn(rows, where);
  return [
    `Page ${numberIn(page, where) + 1}, ${numberIn(size, where)} rows a page`,
    count === 0 ? "the grid has no rows" : `the grid has ${count} row${count === 1 ? "" : "s"}`,
  ];
}

const steps: Readonly<Record<string, string>> = {
  next: "you go to the next page",
  previous: "you go to the page before",
  addARow: "the app adds a row",
  removeARow: "the app removes a row",
  removeEveryRow: "the app removes every row",
  sort: "you sort the rows",
  resize: "the app gives a page another size",
};

export function step(action: string): string {
  return stepWords(steps, action, where);
}
