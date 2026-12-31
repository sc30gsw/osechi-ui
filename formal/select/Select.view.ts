import { parseAction } from "#/scripts/formal/state-graph.ts";
import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the select view";

const typedTextShows = "The typed text shows";
const waitsForOptions = "The options are not there yet";

export const title = "What a searchable Select shows as its user types, chooses and leaves it";

type Vars = { opened: TlaValue; held: TlaValue; typed: TlaValue; known: TlaValue };

function shownIn({ held, typed, known }: Vars): string {
  if (stringIn(typed, where) !== "none") return typedTextShows;
  if (stringIn(held, where) === "none") return "Nothing is chosen";
  return known === true ? "The label of the value shows" : waitsForOptions;
}

export function state(vars: Vars): string[] {
  const shown = shownIn(vars);
  if (shown === waitsForOptions || shown === typedTextShows) return [shown];
  return [shown, vars.opened === true ? "the list is open" : "the list is shut"];
}

const steps: Readonly<Record<string, string | null>> = {
  type: "you write in the field",
  choose: "you pick an option",
  press: "you tap the field",
  escape: "you dismiss the list",
  leave: "the focus goes elsewhere",
  load: "the options arrive",
  clear: null,
  fill: null,
  write: null,
};

export function step(action: string): string | null {
  const said = steps[parseAction(action).action];
  if (said === undefined) throw new Error(`${action} is no action of the select model.`);
  return said;
}
