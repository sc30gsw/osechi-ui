import { stackedModals } from "#/apps/playground/src/sections/modal-stack-setups.ts";
import { listed } from "#/scripts/repository.ts";

function nameOf(modal: unknown): string {
  const found = typeof modal === "number" ? stackedModals[modal] : undefined;
  if (found === undefined) {
    throw new Error(
      `${String(modal)} is no Modal of ${listed(stackedModals.map(({ label }) => label))}.`,
    );
  }
  return found.label;
}

function stackedIn(stack: unknown): unknown[] {
  if (Array.isArray(stack)) return stack;
  if (typeof stack !== "object" || stack === null) return [];
  return Object.entries(stack)
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([, modal]) => modal);
}

export const title = `The playground's three Modals in one stack: ${listed(stackedModals.map(({ label }) => label))}`;

export function state(vars: { stack: unknown; covered: unknown }): Record<string, string> {
  const stacked = stackedIn(vars.stack);
  const covered = Array.isArray(vars.covered) ? vars.covered : [];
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
