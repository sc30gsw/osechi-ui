import { account, setupOf, tabNamesOf } from "#/apps/playground/src/sections/tabs-setups.ts";
import { disabledNamesOf, isNull, tabWord } from "#/formal/tabs/view-words.ts";
import { listed } from "#/scripts/repository.ts";

const names = tabNamesOf(account);
const tab = (value: unknown) => tabWord(names, value, "no tab");

export const title = `Stepping over a disabled tab in the playground's ${account} setup, with ${listed(disabledNamesOf(setupOf(account)))} disabled and wrapping`;

export const colors = {
  "Before the key": "tan",
  "The list handles the key": "teal",
  "The SDK's roving focus": "blue",
} as const;

type Vars = { stepped: { handled?: unknown; to?: unknown } | "Null"; from: unknown };

export function group({ stepped }: Vars): keyof typeof colors {
  if (isNull(stepped)) return "Before the key";
  return stepped.handled === true ? "The list handles the key" : "The SDK's roving focus";
}

export function state({ stepped, from }: Vars): string {
  if (isNull(stepped)) return `focus on ${tab(from)}`;
  if (stepped.handled !== true) return "the key is left to the SDK's roving focus";
  return stepped.to === from
    ? `the list keeps focus on ${tab(from)}`
    : `the list steps focus over to ${tab(stepped.to)}`;
}

export function step(action: string, from: { key: unknown }): string {
  return action === "pressTheKey" ? `you press ${String(from.key)}` : "nothing more happens";
}
