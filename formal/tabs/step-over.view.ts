import { account, tabNamesOf } from "#/apps/playground/src/sections/tabs-setups.ts";

const names = tabNamesOf(account);
const tab = (value: unknown) => (typeof value === "number" ? names[value] : "no tab");

export const title =
  "Stepping over a disabled tab in the playground's Account setup, with Billing disabled and wrapping";

export const colors = {
  "Before the key": "tan",
  "The list steps over": "teal",
  "The SDK's roving focus": "blue",
};

type Stepped = { handled?: unknown; to?: unknown };

export function group(vars: { stepped: Stepped | string }): string {
  if (typeof vars.stepped === "string") return "Before the key";
  return vars.stepped.handled === true ? "The list steps over" : "The SDK's roving focus";
}

export function state(vars: { stepped: Stepped | string; from: unknown }): string {
  if (typeof vars.stepped === "string") return `focus on ${tab(vars.from)}`;
  return vars.stepped.handled === true
    ? `the list steps focus over to ${tab(vars.stepped.to)}`
    : "the key is left to the SDK's roving focus";
}

export function step(action: string, from: { key: unknown }): string {
  return action === "pressTheKey" ? `you press ${String(from.key)}` : "nothing more happens";
}
