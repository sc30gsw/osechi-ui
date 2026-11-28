import { controlled, tabNamesOf } from "#/apps/playground/src/sections/tabs-setups.ts";

const names = tabNamesOf(controlled);
const tab = (value: unknown) => (typeof value === "number" ? names[value] : "none");

export const title =
  "Controlled Tabs as the playground's Controlled list, with Inbox, Drafts and Locked, an app that follows every request and Locked refusing a click";

type Controlled = { value: unknown; focused: unknown; asked: unknown; refused: unknown };

const asking = (vars: Controlled) => vars.asked !== "Undefined";

export function state(vars: Controlled): string[] {
  const focus = typeof vars.focused === "number" ? tab(vars.focused) : "no tab";
  return [
    `the app holds ${tab(vars.value)}`,
    `focus on ${focus}${asking(vars) ? ", which the app is asked for" : ""}`,
  ];
}

export function step(action: string, from: Controlled, to: Controlled): string {
  if (action === "appSelectsNone") return "you press the app's Select none";
  if (action === "appHearsTheRequest") return "the app hears the request";
  if (from.focused === to.focused) return "you press Enter or Space";
  return action.startsWith("click") && to.focused === from.refused
    ? `you click ${tab(to.focused)}, which it refuses`
    : `you go to ${tab(to.focused)}`;
}
