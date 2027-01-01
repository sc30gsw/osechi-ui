import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "A press of the colour scheme toggle while its circle covers the page";

type ToggleVars = { waiting: TlaValue; pictured: TlaValue; down: TlaValue };

function pageOf({ waiting, pictured }: ToggleVars): string {
  if (waiting !== 0) return "A change waits for the browser";
  return pictured === true ? "The circle covers the page" : "At rest";
}

export function state(vars: ToggleVars): string {
  if (vars.down === "up") return pageOf(vars);
  return `${pageOf(vars)}, pointer down ${vars.down === "elsewhere" ? "elsewhere" : "over the button"}`;
}

export function step(action: string): string {
  if (action === "key") return "a key presses the button";
  if (action === "pointerDown") return "the pointer goes down";
  if (action === "pointerUp") return "the pointer goes up";
  if (action === "capture") return "the browser has its picture of the page";
  if (action === "end") return "the circle ends";
  throw new Error(`${action} is no action of the colour scheme toggle model.`);
}
