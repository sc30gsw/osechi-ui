import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export const title =
  "A bound part, with the id the SDK is told, the id and class on the part, and the handlers that run";

type SeamVars = { decided: TlaValue; ran: TlaValue };

export function state(vars: SeamVars): string {
  if (vars.decided !== true) return "Before the part is bound";
  return Array.isArray(vars.ran) && vars.ran.includes("sdk")
    ? "After bind, the SDK heard the event"
    : "After bind, the SDK did not hear the event";
}

export function step(action: string): string {
  if (action !== "bind") throw new Error(`${action} is no action of the seam model.`);
  return "the part is bound";
}
