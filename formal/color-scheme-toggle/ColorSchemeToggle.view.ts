import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "The colour scheme as its toggle is pressed while a change still runs";

type ToggleVars = {
  waiting: TlaValue;
  growing: TlaValue;
  dark: TlaValue;
  wantsDark: TlaValue;
  covered: TlaValue;
};

export function state({ waiting, dark, covered }: ToggleVars): string {
  const scheme = dark === true ? "Dark" : "Light";
  if (waiting === 1) return `${scheme}, one change waits`;
  if (waiting !== 0) return `${scheme}, more changes wait`;
  return covered === true ? `${scheme}, its circle grows` : `${scheme}, at rest`;
}

export function step(action: string, before: ToggleVars, after: ToggleVars): string {
  if (action === "key" || action === "pointer") {
    return before.waiting === after.waiting ? "a press without the circle" : "a press";
  }
  if (action === "capture") return "the browser has its picture of the page";
  if (action === "end") return "the circle has covered the page";
  throw new Error(`${action} is no action of the colour scheme toggle model.`);
}
