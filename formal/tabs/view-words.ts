import type { TabsSetup } from "#/apps/playground/src/sections/tabs-setups.ts";
import { named, noTab } from "#/formal/tabs/setups.ts";

export function tabWord(names: readonly string[], value: unknown, none: string): string {
  if (value === noTab) return none;
  if (typeof value !== "number")
    throw new Error(`${String(value)} is no tab of ${names.join(", ")}.`);
  return named(names, value) ?? none;
}

export function disabledNamesOf(setup: TabsSetup): string[] {
  return setup.tabs.filter(({ disabled }) => disabled).map(({ name }) => name);
}
