import { stackedModals } from "#/apps/playground/src/sections/modal-stack-setups.ts";
import { numberIn, numbersIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { listed } from "#/scripts/repository.ts";

const where = "the Modal stack view";

function nameOf(modal: number): string {
  const found = stackedModals[modal];
  if (found === undefined) {
    throw new Error(`${modal} is no Modal of ${listed(stackedModals.map(({ label }) => label))}.`);
  }
  return found.label;
}

function sequenceOf(value: TlaValue): number[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return numbersIn(value, where);
  }
  return Object.entries(value)
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([, modal]) => numberIn(modal, where));
}

export const title = `The playground's three Modals in one stack: ${listed(stackedModals.map(({ label }) => label))}`;

export function state(vars: { stack: TlaValue; covered: TlaValue }): string {
  const stacked = sequenceOf(vars.stack);
  const covered = numbersIn(vars.covered, where);
  const top = stacked.at(-1);
  if (top === undefined) return "No Modal open";
  if (covered.length === 0) return `${nameOf(top)} open alone`;
  return `${stacked.map(nameOf).join(", then ")}: ${nameOf(top)} on top, ${listed(covered.map(nameOf))} covered`;
}

export function step(action: string): string | null {
  const [verb, modal] = action.split("_");
  if (verb === "open") return `${nameOf(Number(modal))} opens`;
  if (verb === "close") return `${nameOf(Number(modal))} closes`;
  if (action === "escape") return "you press Escape";
  if (action === "closeAll") return null;
  throw new Error(`${action} is no action of the Modal stack model.`);
}
