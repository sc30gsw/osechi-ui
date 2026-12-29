import { booleanIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the picker input view";

export const title =
  "A range input that keeps its own value and asks for a press of its submit button, as you use it";

type Vars = { opened: TlaValue; value: TlaValue; draft: TlaValue };

const ranges: Readonly<Record<string, string>> = {
  none: "no range",
  first: "a start with no end",
  last: "a whole range",
};

const rangeText = (dates: TlaValue) => ranges[stringIn(dates, where)];

export function state(vars: Vars): string {
  if (!booleanIn(vars.opened, where)) {
    return `${group(vars)}, and the input holds ${rangeText(vars.value)}`;
  }
  if (vars.draft === vars.value) return `${group(vars)}, and nothing waits for the submit`;
  return vars.draft === "first"
    ? `${group(vars)}, and a start with no end waits, which the submit does not take`
    : `${group(vars)}, and a change waits for the submit`;
}

export const colors = { "The dropdown is closed": "blue", "The dropdown is open": "teal" };

export function group(vars: Vars): string {
  return booleanIn(vars.opened, where) ? "The dropdown is open" : "The dropdown is closed";
}

const steps: Readonly<Record<string, string>> = {
  open: "you press the input",
  choose: "you pick a date",
  submit: "you press the button that takes the dates",
  clear: "you empty the input with its button",
  dismiss: "you press Escape or outside",
  show: "your code opens the dropdown",
  hide: "your code closes the dropdown",
  give: "your code gives a value",
};

export function step(action: string): string {
  const said = steps[action.split("(")[0]];
  if (said === undefined) throw new Error(`${action} is no action of the picker input model.`);
  return said;
}
