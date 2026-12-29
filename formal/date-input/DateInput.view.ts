import { booleanIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the date input view";

export const title =
  "A clearable input that you type a date in, and that keeps its own value, as you use it";

type Vars = { opened: TlaValue; value: TlaValue; typed: TlaValue };

const days: Readonly<Record<string, string>> = {
  none: "no date",
  first: "day 1",
  last: "day 2",
};

const dateText = (date: TlaValue) => days[stringIn(date, where)];

function textShown({ value, typed }: Vars): string {
  const text = stringIn(typed, where);
  if (text === "nothing") return `shows ${dateText(value)} in its format`;
  if (text === "other") return "shows a text that names no date";
  return text === "none" ? "shows an emptied text" : `shows ${days[text]} as you typed it`;
}

export function state(vars: Vars): string {
  return `${group(vars)}, the input holds ${dateText(vars.value)} and ${textShown(vars)}`;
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
