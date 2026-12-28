import { booleanIn, numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the date input view";

export const title =
  "A clearable input that you type a date in, and that keeps its own value, as you use it";

type Vars = { opened: TlaValue; value: TlaValue; typed: TlaValue };

const noDate = 3;
const nothing = 4;

const dateText = (date: number) => (date === 0 ? "no date" : `day ${date}`);

function textShown({ value, typed }: Vars): string {
  const text = numberIn(typed, where);
  if (text === nothing) return `shows ${dateText(numberIn(value, where))} in its format`;
  if (text === noDate) return "shows a text that names no date";
  return text === 0 ? "shows an emptied text" : `shows day ${text} as you typed it`;
}

export function state(vars: Vars): string {
  return `${group(vars)}, the input holds ${dateText(numberIn(vars.value, where))} and ${textShown(vars)}`;
}

export const colors = { "The dropdown is closed": "blue", "The dropdown is open": "teal" };

export function group(vars: Vars): string {
  return booleanIn(vars.opened, where) ? "The dropdown is open" : "The dropdown is closed";
}

const steps: Readonly<Record<string, string>> = {
  open: "you focus or press the input",
  dismiss: "you press Escape or outside",
  blur: "you leave the input",
  type: "you type",
  choose: "you pick a date",
  clear: "you press the clear button",
  give: "your code gives a value",
  show: "your code opens or closes the dropdown",
};

export function step(action: string): string {
  const said = steps[action.split("_")[0]];
  if (said === undefined) throw new Error(`${action} is no action of the date input model.`);
  return said;
}
