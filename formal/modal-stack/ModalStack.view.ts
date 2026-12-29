import { stackedModals } from "#/apps/playground/src/sections/modal-stack-setups.ts";
import { parseAction } from "#/scripts/formal/state-graph.ts";
import { numbersIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { listed } from "#/scripts/repository.ts";

const where = "the Modal stack view";

export const title = `The playground's three Modals in one stack, ${listed(stackedModals.map(({ label }) => label))}`;

type Vars = { covered: TlaValue; stack: TlaValue };

export function state(vars: Vars): string {
  const open = numbersIn(vars.stack, where).length;
  if (open === 0) return "No Modal open";
  return `${open} open, ${numbersIn(vars.covered, where).length} covered`;
}

const steps: Readonly<Record<string, string>> = {
  open: "your code opens a Modal",
  close: "your code closes a Modal",
  escape: "you press Escape",
  closeAll: "your code closes them all",
};

export function step(label: string): string {
  const { action } = parseAction(label);
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the Modal stack model.`);
  return told;
}
