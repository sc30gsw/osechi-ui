import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export const title =
  "The page's transitions while a component of a provider changes the colour scheme";

type StopVars = { alive: TlaValue; keeps: TlaValue; stopped: TlaValue };

export function state({ alive, keeps, stopped }: StopVars): string {
  if (alive !== true) return "The component is gone";
  const kept = keeps === true ? "with keepTransitions" : "without keepTransitions";
  return `Transitions ${stopped === true ? "turned off" : "running"}, ${kept}`;
}

export function step(action: string): string {
  if (action === "change") return "the component sets another colour scheme";
  if (action === "serverChange") return "the component sets another colour scheme on the server";
  if (action === "settle") return "the browser has applied the new scheme";
  if (action === "unmount") return "the component leaves the page";
  if (action === "mount") return "the component comes back";
  if (action === "toggleKeep") return "keepTransitions is switched";
  throw new Error(`${action} is no action of the transition stop model.`);
}
