import { booleansIn, numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

const where = "the row focus view";
const none = 0;

type Vars = { shown: TlaValue; focus: TlaValue; tabStop: TlaValue };

export const title =
  "Where Tab enters the rows of a data grid and where its keys move focus, for up to four rows that come and go";

export function state({ shown, focus, tabStop }: Vars): string {
  const rows = booleansIn(shown, where).flatMap((isShown, at) => (isShown ? [at + 1] : []));
  if (rows.length === 0) return "No row is shown";
  const which = numberIn(tabStop, where) === Math.min(...rows) ? "the first row" : "a later row";
  return numberIn(focus, where) === none
    ? `Focus is elsewhere, and Tab enters at ${which}`
    : `Focus is on ${which}`;
}

const steps: Readonly<Record<string, string>> = {
  press: "you press a key",
  focusOn: "you click a row",
  comeOrGo: "rows come or go",
  turnPage: "rows come or go",
};

export function step(label: string): string {
  return stepWords(steps, label, where);
}
