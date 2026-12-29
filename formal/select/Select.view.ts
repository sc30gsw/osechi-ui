import { parseAction } from "#/scripts/formal/state-graph.ts";
import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the select view";

export const title = "What a searchable Select shows as its user types, chooses and leaves it";

type Vars = { opened: TlaValue; held: TlaValue; typed: TlaValue; known: TlaValue };

export function state({ opened, held, typed, known }: Vars): string[] {
  const value = stringIn(held, where);
  const label = known === true && value !== "none" ? `${value} shows` : "The field is empty";
  return [
    stringIn(typed, where) === "none" ? label : "The typed text shows",
    value === "none" ? "nothing is chosen" : `${value} is chosen`,
    opened === true ? "the list is open" : "the list is shut",
    ...(known === true ? [] : ["the options are not there yet"]),
  ];
}

const steps: Readonly<Record<string, string>> = {
  type: "you type",
  press: "you press the field",
  escape: "you press Escape",
  leave: "you leave the field",
  clear: "you press the clear button",
  load: "the options arrive",
};

export function step(action: string): string {
  const { action: verb, parameters } = parseAction(action);
  const [choice] = parameters.map((choice) => stringIn(choice, where));
  if (verb === "choose") return `you choose ${choice}`;
  if (verb === "fill") return `the browser fills in ${choice}`;
  if (verb === "write")
    return choice === "none" ? "the app empties it" : `the app writes ${choice}`;
  const said = steps[verb];
  if (said === undefined) throw new Error(`${action} is no action of the select model.`);
  return said;
}
