import { modelledAccordion } from "#/apps/playground/src/sections/accordion-setups.ts";
import { listed } from "#/scripts/repository.ts";

const labels = modelledAccordion.items.map(({ label }) => label);
const disabled = modelledAccordion.items.filter((item) => item.disabled).map(({ label }) => label);

function labelOf(index: unknown): string {
  return typeof index === "number" ? (labels[index] ?? "no item") : "no item";
}

export const title = `The playground's modelled accordion: one item open at most, focus wrapping, ${listed(disabled)} disabled`;

export function state(vars: { open: unknown; focused: unknown }): Record<string, string> {
  const open = Array.isArray(vars.open) ? vars.open : [];
  return {
    Open: open.length === 0 ? "Every item closed" : `${listed(open.map(labelOf))} open`,
    Focus:
      typeof vars.focused === "number" ? `Focus on ${labelOf(vars.focused)}` : "Focus elsewhere",
  };
}

export function step(action: string): string {
  const [verb, argument, ...more] = action.split("_");
  if (verb === "pressControl") return `you press ${labelOf(Number(argument))}`;
  if (verb === "agentSets") {
    const items = argument === undefined ? [] : [argument, ...more].map(Number).map(labelOf);
    return items.length === 0 ? "an agent closes every item" : `an agent opens ${listed(items)}`;
  }
  return `you press ${argument}`;
}
