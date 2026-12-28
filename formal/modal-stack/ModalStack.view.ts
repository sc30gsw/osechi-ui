import { stackedModals } from "#/apps/playground/src/sections/modal-stack-setups.ts";
import { parseAction } from "#/scripts/formal/state-graph.ts";
import { numbersIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { listed } from "#/scripts/repository.ts";

const where = "the Modal stack view";

function nameOf(modal: number): string {
  const found = stackedModals[modal];
  if (found === undefined) {
    throw new Error(`${modal} is no Modal of ${listed(stackedModals.map(({ label }) => label))}.`);
  }
  return found.label;
}

export const title = `The playground's three Modals in one stack, ${listed(stackedModals.map(({ label }) => label))}`;

type Vars = { stack: TlaValue; covered: TlaValue };

export function state(vars: Vars): string {
  const stacked = numbersIn(vars.stack, where);
  const covered = numbersIn(vars.covered, where);
  const top = stacked.at(-1);
  if (top === undefined) return "No Modal open";
  if (covered.length === 0) return `${nameOf(top)} open alone`;
  return `${stacked.map(nameOf).join(", then ")}: ${nameOf(top)} on top, ${listed(covered.map(nameOf))} covered`;
}

function movedBetween(some: TlaValue, others: TlaValue): string | undefined {
  const kept = numbersIn(others, where);
  const moved = numbersIn(some, where).find((modal) => !kept.includes(modal));
  return moved === undefined ? undefined : nameOf(moved);
}

export function step(label: string, from: Vars, to: Vars): string | null {
  const { action } = parseAction(label);
  if (action === "open") {
    return `${movedBetween(to.stack, from.stack) ?? "a Modal that is open already"} opens`;
  }
  if (action === "close") {
    return `${movedBetween(from.stack, to.stack) ?? "a Modal that is not open"} closes`;
  }
  if (action === "escape") return "you press Escape";
  if (action === "closeAll") return null;
  throw new Error(`${action} is no action of the Modal stack model.`);
}
