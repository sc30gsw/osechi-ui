import { optional, tabNamesOf } from "#/apps/playground/src/sections/tabs-setups.ts";

const names = tabNamesOf(optional);
const tab = (value: unknown) => (typeof value === "number" ? names[value] : "no tab");

export const title =
  "The roving list as the playground's Optional setup, with Archive and Trash disabled, wrapping, arrows that select and a click that deselects";

export const colors = { "Nothing selected": "tan", "A tab selected": "teal" };

export function group(vars: { selected: unknown }): string {
  return typeof vars.selected === "number" ? "A tab selected" : "Nothing selected";
}

export function state(vars: { selected: unknown; focused: unknown }): string {
  return `${tab(vars.selected)} selected, focus on ${tab(vars.focused)}`;
}

export function step(
  _action: string,
  _from: unknown,
  to: { last: unknown; focused: unknown },
): string {
  if (to.last === "click") return `you click ${tab(to.focused)}`;
  if (to.last === "clickDisabled") return "you click a disabled tab";
  return `you press ${String(to.last)}`;
}
