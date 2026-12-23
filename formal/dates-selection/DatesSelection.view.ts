import { numberIn, numbersIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the dates selection view";

export const title =
  "What a picker that holds its own value selects, from an empty range, as you pick and its type changes";

type Vars = { type: TlaValue; value: TlaValue; hovered: TlaValue };

function rangeText(start: number, end: number, hovered: number): string {
  if (start === 0) return end === 0 ? "No date is picked" : "Only the end is set";
  if (end !== 0) return "The start and the end are picked";
  return hovered === 0
    ? "The start is picked"
    : "The start is picked, with a preview to the pointer";
}

function datesText(count: number): string {
  if (count === 0) return "No date is picked";
  return count === 1 ? "One date is picked" : `${count} dates are picked`;
}

export function state(vars: Vars): string {
  const value = numbersIn(vars.value, where);
  return stringIn(vars.type, where) === "range"
    ? rangeText(value[0], value[1], numberIn(vars.hovered, where))
    : datesText(value.filter((date) => date !== 0).length);
}

const groups: Readonly<Record<string, string>> = {
  default: "One date",
  multiple: "Several dates",
  range: "A range",
};

export function group(vars: Vars): string {
  return groups[stringIn(vars.type, where)];
}

const steps: Readonly<Record<string, string>> = {
  pick: "you click a date",
  hover: "you point at a date",
  leave: "the pointer goes off the calendar",
  preset: "you choose a ready-made value",
  toDefault: "your code changes the type",
  toMultiple: "your code changes the type",
  toRange: "your code changes the type",
};

export function step(action: string): string {
  const said = steps[action.split("_")[0]];
  if (said === undefined) throw new Error(`${action} is no action of the dates selection model.`);
  return said;
}
