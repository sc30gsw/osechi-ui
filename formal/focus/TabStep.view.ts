import { booleanIn, numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the tab step view";

export const title =
  "Tab and Shift+Tab from the first stop of a trap with up to three stops that take focus or not";

type StepVars = { from: TlaValue; backwards: TlaValue; at: TlaValue };

export function state(vars: StepVars): string {
  const at = numberIn(vars.at, where);
  return `Focus on stop ${at === 0 ? numberIn(vars.from, where) : at}`;
}

export function step(action: string, from: StepVars, to: StepVars): string {
  if (action !== "press") throw new Error(`${action} is no action of the tab step model.`);
  const at = numberIn(to.at, where);
  return booleanIn(from.backwards, where)
    ? `Shift+Tab [stop ${at} is the last that takes focus]`
    : `Tab [stop ${at} is the next that takes focus]`;
}
