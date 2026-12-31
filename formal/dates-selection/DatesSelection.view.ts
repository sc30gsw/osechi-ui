import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the dates selection view";

export const title =
  "What a picker that holds its own value selects, from an empty range, as you pick and its type changes";

const noStart = "No date is picked, or only the end of a range is";

type Vars = { type: TlaValue; value: TlaValue; hovered: TlaValue };

function datesIn(value: TlaValue): number[] {
  if (typeof value !== "object" || value === null) throw new Error(`${where}: no list of dates.`);
  return Object.values(value).map((date) => numberIn(date, where));
}

function rangeText(start: number, end: number, hovered: number): string {
  if (start === 0) return noStart;
  if (end !== 0) return "The start and the end are picked";
  return hovered === 0
    ? "The start is picked"
    : "The start is picked, with a preview to the pointer";
}

function datesText(count: number): string {
  if (count === 0) return noStart;
  return count === 1 ? "One date is picked" : "Several dates are picked";
}

function isRange(vars: Vars): boolean {
  return stringIn(vars.type, where) === "range";
}

export function state(vars: Vars): string {
  const value = datesIn(vars.value);
  return isRange(vars)
    ? rangeText(value[0], value[1], numberIn(vars.hovered, where))
    : datesText(value.filter((date) => date !== 0).length);
}

const groups: Readonly<Record<string, string>> = {
  default: "One date",
  multiple: "Several dates",
  range: "A range",
};

export const colors = { "One date": "blue", "Several dates": "purple", "A range": "teal" };

export function group(vars: Vars): string {
  return groups[stringIn(vars.type, where)];
}

const steps: Readonly<Record<string, string>> = {
  pick: "you click a date",
  hover: "you point at a date",
  leave: "the pointer goes off the calendar",
  give: "your code gives another value",
  preset: "you choose a ready-made value",
  toDefault: "your code changes the type",
  toMultiple: "your code changes the type",
  toRange: "your code changes the type",
};

export function step(action: string, from: Vars, to: Vars): string | null {
  const said = steps[action];
  if (said === undefined) throw new Error(`${action} is no action of the dates selection model.`);
  const bothPicked = state(from) !== noStart && state(to) !== noStart;
  return bothPicked && isRange(from) !== isRange(to) ? null : said;
}
