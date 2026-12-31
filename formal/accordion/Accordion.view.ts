import { modelledAccordion } from "#/apps/playground/src/sections/accordion-setups.ts";
import { listed } from "#/scripts/repository.ts";

const labels = modelledAccordion.items.map(({ label }) => label);
const disabled = modelledAccordion.items.filter((item) => item.disabled).map(({ label }) => label);

function labelOf(index: unknown): string {
  return typeof index === "number" ? (labels[index] ?? "no item") : "no item";
}

export const title = `The playground's modelled accordion, one item open at most, focus wrapping, ${listed(disabled)} disabled`;

type Vars = { open: unknown; focused: unknown };

function openIn({ open }: Vars): string[] {
  return Array.isArray(open) ? open.map(labelOf) : [];
}

export function state(vars: Vars): string {
  const open = openIn(vars);
  return open.length === 0 ? "Every item closed" : `${listed(open)} open`;
}

export function step(action: string, _from: unknown, to: Vars): string {
  if (action === "pressControl") return `you press ${labelOf(to.focused)}`;
  if (action === "press") return "you press a key";
  const open = openIn(to);
  return open.length === 0 ? "an agent closes every item" : `an agent opens ${listed(open)}`;
}
