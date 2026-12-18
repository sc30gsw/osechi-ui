import { numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title =
  "Focus lands before the trap that guards: where the trap brings it back, for up to three stops";

type BringBackVars = { focus: TlaValue; at: TlaValue; fromOutsideThePage: TlaValue };

export function state(vars: BringBackVars): string {
  const from = vars.fromOutsideThePage === true ? "from outside the page" : "from the page";
  if (vars.focus === "landed") return `Focus landed before the trap, ${from}`;
  if (vars.focus === "container") return "Focus on the container";
  return `Focus on stop ${numberIn(vars.at, "the bring back view")}`;
}

export function step(action: string, from: BringBackVars, to: BringBackVars): string {
  if (action !== "bringBack") throw new Error(`${action} is no action of the bring back model.`);
  if (to.focus === "container") return "the trap brings focus back [no stop takes focus]";
  const end = from.fromOutsideThePage === true ? "first" : "last";
  return `the trap brings focus back [stop ${numberIn(to.at, "the bring back view")} is the ${end} that takes focus]`;
}
