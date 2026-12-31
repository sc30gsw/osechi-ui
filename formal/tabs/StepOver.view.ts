import { account, setupOf, tabNamesOf } from "#/apps/playground/src/sections/tabs-setups.ts";
import { disabledNamesOf, tabWord } from "#/formal/tabs/view-words.ts";
import { listed } from "#/scripts/repository.ts";

const names = tabNamesOf(account);
const tab = (value: unknown) => tabWord(names, value, "no tab");

export const title = `Stepping over a disabled tab in the playground's ${account} setup, with ${listed(disabledNamesOf(setupOf(account)))} disabled and wrapping`;

export const colors = {
  "Before the key": "tan",
  "The list handles the key": "teal",
  "The SDK's roving focus": "blue",
} as const;

type Vars = { pressed: unknown; handled: unknown; to: unknown; from: unknown };

export function group({ pressed, handled }: Vars): keyof typeof colors {
  if (pressed !== true) return "Before the key";
  return handled === true ? "The list handles the key" : "The SDK's roving focus";
}

export function state({ pressed, handled, to, from }: Vars): string {
  if (pressed !== true) return `focus on ${tab(from)}`;
  if (handled !== true) return "the key is left to the SDK's roving focus";
  return to === from
    ? `the list keeps focus on ${tab(from)}`
    : `the list steps focus over to ${tab(to)}`;
}

export function step(_action: string, from: { key: unknown }): string {
  return `you press ${String(from.key)}`;
}
