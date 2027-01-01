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
  if (waiting === 2) return `${scheme}, two changes wait`;
  return covered === true ? `${scheme}, its circle grows` : `${scheme}, at rest`;
}

export function step(action: string): string {
  const name = action.split("(")[0];
  const how = action.includes("TRUE") ? "animated" : "not animated";
  if (name === "key") return `a key presses the button, ${how}`;
  if (name === "pointer") return `the button is pressed, ${how}`;
  if (name === "capture") return "the browser has its picture of the page";
  if (name === "end") return "the circle has covered the page";
  throw new Error(`${action} is no action of the colour scheme toggle model.`);
}
