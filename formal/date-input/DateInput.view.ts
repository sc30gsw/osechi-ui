import { booleanIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the date input view";

export const title =
  "A clearable input that you type a date in, and that keeps its own value, as you use it";

type Vars = { opened: TlaValue; typed: TlaValue };

function textShown(typed: string): string {
  if (typed === "nothing") return "its value in its format";
  return typed === "other" ? "a text that names no date" : "its value as you typed it";
}

export function state(vars: Vars): string {
  return `${group(vars)}, and the input shows ${textShown(stringIn(vars.typed, where))}`;
}

export const colors = { "The dropdown is closed": "blue", "The dropdown is open": "teal" };

export function group(vars: Vars): string {
  return booleanIn(vars.opened, where) ? "The dropdown is open" : "The dropdown is closed";
}

const steps: Readonly<Record<string, string>> = {
  open: "you focus or press the input",
  dismiss: "you press Escape or outside",
  blur: "you leave the input",
  write: "you type",
  choose: "you pick a date",
  clear: "you empty the input with its button",
  give: "your code gives a value",
  show: "your code opens or closes the dropdown",
};

export function step(action: string): string {
  const said = steps[action.split("(")[0]];
  if (said === undefined) throw new Error(`${action} is no action of the date input model.`);
  return said;
}
