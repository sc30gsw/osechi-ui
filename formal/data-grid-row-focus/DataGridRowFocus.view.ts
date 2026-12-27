import { numberIn, numbersIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the row focus view";
const none = 0;

type Vars = { shown: TlaValue; focus: TlaValue; tabStop: TlaValue };

export const title =
  "Where Tab enters the rows of a data grid and where its keys move focus, for up to four rows that come and go";

function rowAt(value: TlaValue, otherwise: string): string {
  const row = numberIn(value, where);
  return row === none ? otherwise : `row ${row}`;
}

export function state({ shown, focus, tabStop }: Vars): string {
  const rows = numbersIn(shown, where);
  const shows = rows.length === 0 ? "no row" : `rows ${rows.join(", ")}`;
  return `${shows}, Tab enters at ${rowAt(tabStop, "none")}, focus is on ${rowAt(focus, "none")}`;
}

export function step(label: string, _from: Vars, to: Vars): string {
  const [action, value] = stringIn(label, where).split("_");
  if (action === "press") return `you press ${value}`;
  if (action === "focusOn") return `you click row ${value}`;
  if (action === "turnPage") return "the other rows are shown";
  if (action !== "switch") throw new Error(`${label} is no action of the row focus model.`);
  return `row ${value} ${numbersIn(to.shown, where).includes(Number(value)) ? "comes" : "goes"}`;
}
