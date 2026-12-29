import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the Calendar view";

export const title =
  "What a Calendar that holds its own page and level shows, and which control has focus, as you press and use the keys";

type Vars = { level: TlaValue; focus: TlaValue };

const shown: Readonly<Record<string, string>> = {
  month: "The days of a month",
  year: "The months of a year",
  decade: "The years of a decade",
};

const focused: Readonly<Record<string, string>> = {
  outside: "focus outside",
  grid: "focus in the grid",
  label_1: "focus on a label",
  label_2: "focus on a label",
  previous: "focus on Previous",
  next: "focus on Next",
};

export function state(vars: Vars): string {
  return focused[stringIn(vars.focus, where)];
}

export const colors = {
  "The days of a month": "blue",
  "The months of a year": "purple",
  "The years of a decade": "teal",
};

export function group(vars: Vars): string {
  return shown[stringIn(vars.level, where)];
}

const steps: Readonly<Record<string, string>> = {
  label: "you press a label",
  previous: "you press Previous",
  next: "you press Next",
  month: "you pick a month",
  year: "you pick a year",
  yearBack: "you press a year key",
  yearOn: "you press a year key",
  decadeBack: "you press a decade key",
  decadeOn: "you press a decade key",
  yearsKey: "you press Y",
  enter: "you tab into the grid",
  leave: "you tab out of the calendar",
};

export function step(action: string): string {
  const said = steps[action.split(/[_(]/)[0]];
  if (said === undefined) throw new Error(`${action} is no action the Calendar view draws.`);
  return said;
}
