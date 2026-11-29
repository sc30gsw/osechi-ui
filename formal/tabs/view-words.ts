import type { TabsSetup } from "#/apps/playground/src/sections/tabs-setups.ts";
import { named } from "#/formal/tabs/setups.ts";
import { tlaText } from "#/scripts/formal/tla-value.ts";

export function isNull(value: unknown): value is "Null" {
  return value === tlaText(null);
}

export function isUndefined(value: unknown): value is "Undefined" {
  return value === tlaText(undefined);
}

export function tabWord(names: readonly string[], value: unknown, none: string): string {
  if (isNull(value)) return none;
  if (typeof value !== "number")
    throw new Error(`${String(value)} is no tab of ${names.join(", ")}.`);
  return named(names, value) ?? none;
}

export function listed(names: readonly string[]): string {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export function disabledNamesOf(setup: TabsSetup): string[] {
  return setup.tabs.filter(({ disabled }) => disabled).map(({ name }) => name);
}
