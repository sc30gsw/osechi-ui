import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the trap stack view";

export const title = "Three focus traps in one document, turned on and off";

function trapsOf(value: TlaValue): string[] {
  if (Array.isArray(value)) return value.map((trap) => stringIn(trap, where));
  if (typeof value !== "object" || value === null) {
    throw new Error("the trap stack view reads a list of traps.");
  }
  return Object.entries(value)
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([, trap]) => stringIn(trap, where));
}

export function state(vars: { order: TlaValue; guarding: TlaValue }): string {
  const order = trapsOf(vars.order);
  if (order.length === 0) return "No trap on";
  return `${order.join(", then ")} on: ${trapsOf(vars.guarding).join(" and ") || "none"} guards`;
}

export function step(action: string): string {
  const [verb, trap] = action.split("_");
  if (verb === "activate") return `trap ${trap} turns on`;
  if (verb === "release") return `trap ${trap} turns off`;
  throw new Error(`${action} is no action of the trap stack model.`);
}
