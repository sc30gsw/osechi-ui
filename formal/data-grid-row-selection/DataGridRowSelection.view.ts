import { booleanIn, booleansIn, numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

const where = "the row selection view";
const none = 0;

type Vars = { several: TlaValue; selected: TlaValue; anchor: TlaValue };

export const title =
  "Which rows of a data grid are selected as boxes are pressed, with Shift or without, and rows are clicked, sorted and taken away";

function countOf(selected: number, several: boolean): string {
  if (selected === 1) return "One row is selected";
  return several ? "Several rows are selected" : "Too many rows are selected";
}

export function state({ several, selected, anchor }: Vars): string {
  const chosen = booleansIn(selected, where).filter(Boolean).length;
  if (chosen === 0) return "No row is selected";
  const count = countOf(chosen, booleanIn(several, where));
  const range = numberIn(anchor, where) === none ? "no range has a start" : "a range has a start";
  return `${count}, and ${range}`;
}

const steps: Readonly<Record<string, string>> = {
  press: "you press a box",
  shiftPress: "you press a box with Shift",
  clickRow: "you click a row",
  pressAll: "you press the box of the header",
  show: "other rows show, or in another order",
};

export function step(label: string): string {
  return stepWords(steps, label, where);
}
