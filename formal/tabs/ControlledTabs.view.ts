import {
  controlled,
  controlledSetupOf,
  tabNamesOf,
} from "#/apps/playground/src/sections/tabs-setups.ts";
import { isUndefined, tabWord } from "#/formal/tabs/view-words.ts";
import { listed } from "#/scripts/repository.ts";

const names = tabNamesOf(controlled);
const { follows, refused } = controlledSetupOf(controlled);
const app = follows ? "an app that follows every request" : "an app that holds its value";

export const title = `Controlled Tabs as the playground's ${controlled} list, with ${listed(names)}, ${app} and ${refused ?? "no tab"} refusing a click`;

type Controlled = { value: unknown; focused: unknown; asked: unknown; refused: unknown };

export function state(vars: Controlled): string[] {
  const asked = isUndefined(vars.asked)
    ? ""
    : vars.asked === vars.focused
      ? ", which the app is asked for"
      : `, and the app is asked for ${tabWord(names, vars.asked, "none")}`;
  return [
    `the app holds ${tabWord(names, vars.value, "none")}`,
    `focus on ${tabWord(names, vars.focused, "no tab")}${asked}`,
  ];
}

export function step(action: string, from: Controlled, to: Controlled): string {
  if (action === "appSelectsNone") return "you press the app's Select none";
  if (action === "appHearsTheRequest") return "the app hears the request";
  if (action.startsWith("agent_")) {
    const request = action.slice("agent_".length);
    return `an agent sets ${request === "none" ? "no tab" : tabWord(names, Number(request), "no tab")}`;
  }
  const onto = tabWord(names, to.focused, "no tab");
  if (action.startsWith("click")) {
    if (to.focused === from.refused) return `you click ${onto}, which it refuses`;
    if (from.focused === to.focused) return `you click ${onto}, which has focus`;
  } else if (from.focused === to.focused) {
    return `you press ${action.slice("press_".length)}`;
  }
  return `you go to ${onto}`;
}
