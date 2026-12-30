import {
  booleanIn,
  numberIn,
  numbersIn,
  stringIn,
  type TlaValue,
} from "#/scripts/formal/tla-value.ts";

const where = "the row selection view";
const none = 0;

type Vars = { several: TlaValue; selected: TlaValue; anchor: TlaValue };

export const title =
  "Which rows of a data grid are selected as boxes are pressed, with Shift or without, and rows are clicked, sorted and taken away";

function countOf(selected: number, several: boolean): string {
  if (selected === 0) return "No row is selected";
  if (selected === 1) return "One row is selected";
  return several ? "Several rows are selected" : "Too many rows are selected";
}

export function state({ several, selected, anchor }: Vars): string {
  const count = countOf(numbersIn(selected, where).length, booleanIn(several, where));
  const range = numberIn(anchor, where) === none ? "no range has a start" : "a range has a start";
  return `${count}, and ${range}`;
}

export function step(label: string): string {
  const [action] = stringIn(label, where).split("_");
  if (action === "press") return "you press a box";
  if (action === "shiftPress") return "you press a box with Shift";
  if (action === "clickRow") return "you click a row";
  if (action === "pressAll") return "you press the box of the header";
  if (action === "show") return "other rows show, or in another order";
  throw new Error(`${label} is no action of the row selection model.`);
}
