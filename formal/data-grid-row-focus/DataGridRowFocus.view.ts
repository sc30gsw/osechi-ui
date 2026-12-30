import { parseAction } from "#/scripts/formal/state-graph.ts";
import { booleansIn, numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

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

export function step(label: string): string {
  const {
    action,
    parameters: [key],
  } = parseAction(label);
  if (action === "press") return `you press ${key === undefined ? "a key" : stringIn(key, where)}`;
  if (action === "focusOn") return "you click a row";
  if (action === "comeOrGo" || action === "turnPage") return "rows come or go";
  throw new Error(`${label} is no action of the row focus model.`);
}
