import { stackedModals } from "#/apps/playground/src/sections/modal-stack-setups.ts";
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

export const title = `The playground's three Modals in one stack: ${listed(stackedModals.map(({ label }) => label))}`;

export function state(vars: { stack: TlaValue; covered: TlaValue }): Record<string, string> {
  const stacked = numbersIn(vars.stack, where);
  const covered = numbersIn(vars.covered, where);
  return {
    Stack:
      stacked.length === 0
        ? "No Modal open"
        : `${stacked.map(nameOf).join(", then ")}, the last on top`,
    Covered: covered.length === 0 ? "No Modal covered" : `${listed(covered.map(nameOf))} covered`,
  };
}

export function step(action: string): string {
  const [verb, modal] = action.split("_");
  if (verb === "open") return `${nameOf(Number(modal))} opens`;
  if (verb === "close") return `${nameOf(Number(modal))} closes`;
  if (action === "escape") return "you press Escape";
  return "every Modal closes";
}
