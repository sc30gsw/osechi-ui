import { numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

const where = "the DataGridPagination view";

export const title = "Which page a DataGrid shows as its rows and the size of a page change";

type Vars = { rows: TlaValue; size: TlaValue; page: TlaValue };

function placeOf(at: number, pageCount: number): string {
  if (pageCount === 0) return "The grid has no rows";
  if (pageCount === 1) return "The only page";
  if (at === 1) return "The first of several pages";
  return at === pageCount ? "The last of several pages" : "A page between";
}

export function state({ rows, size, page }: Vars): string[] {
  const pageCount = Math.ceil(numberIn(rows, where) / numberIn(size, where));
  return [placeOf(numberIn(page, where) + 1, pageCount)];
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
