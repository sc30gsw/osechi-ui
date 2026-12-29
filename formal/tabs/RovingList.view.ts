import { optional, setupOf, tabNamesOf } from "#/apps/playground/src/sections/tabs-setups.ts";
import { noTab } from "#/formal/tabs/setups.ts";
import { disabledNamesOf, tabWord } from "#/formal/tabs/view-words.ts";
import { listed } from "#/scripts/repository.ts";

const names = tabNamesOf(optional);
const tab = (value: unknown) => tabWord(names, value, "no tab");

export const title = `The roving list as the playground's ${optional} setup, with ${listed(disabledNamesOf(setupOf(optional)))} disabled, not wrapping, arrows that select and a click that deselects`;

export const colors = { "Nothing selected": "tan", "A tab selected": "teal" } as const;

export function group(vars: { selected: unknown }): keyof typeof colors {
  return vars.selected === noTab ? "Nothing selected" : "A tab selected";
}

export function state(vars: { selected: unknown; focused: unknown; inPanel: unknown }): string {
  const focus = vars.inPanel === true ? `the panel of ${tab(vars.selected)}` : tab(vars.focused);
  return `${tab(vars.selected)} selected, focus on ${focus}`;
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
