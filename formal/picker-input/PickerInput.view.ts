import { booleanIn, numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the picker input view";

export const title =
  "A range input that keeps its own value and asks for a press of its submit button, as you use it";

type Vars = { opened: TlaValue; value: TlaValue; draft: TlaValue };

function datesIn(value: TlaValue): number[] {
  if (typeof value !== "object" || value === null) throw new Error(`${where}: no list of dates.`);
  return Object.values(value).map((date) => numberIn(date, where));
}

function rangeText(value: TlaValue): string {
  const [start, end] = datesIn(value);
  if (start === 0) return "no range";
  return end === 0 ? "a start with no end" : "a whole range";
}

const isDrafted = (vars: Vars) => datesIn(vars.draft).join() !== datesIn(vars.value).join();

export function state(vars: Vars): string {
  const held = `${group(vars)}, and the input holds ${rangeText(vars.value)}`;
  return isDrafted(vars) ? `${held} while ${rangeText(vars.draft)} waits for the submit` : held;
}

export const colors = { "The dropdown is closed": "blue", "The dropdown is open": "teal" };

export function group(vars: Vars): string {
  return booleanIn(vars.opened, where) ? "The dropdown is open" : "The dropdown is closed";
}

const steps: Readonly<Record<string, string>> = {
  open: "you open the dropdown",
  choose: "you pick a date",
  submit: "you press the submit button",
  clear: "you press the clear button",
  dismiss: "you press Escape or outside",
  show: "your code opens the dropdown",
  hide: "your code closes the dropdown",
  give: "your code gives a value",
};

export function step(action: string): string {
  const said = steps[action.split("_")[0]];
  if (said === undefined) throw new Error(`${action} is no action of the picker input model.`);
  return said;
}
