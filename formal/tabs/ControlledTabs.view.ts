import {
  controlled,
  controlledSetupOf,
  tabNamesOf,
} from "#/apps/playground/src/sections/tabs-setups.ts";
import { nothingAsked } from "#/formal/tabs/setups.ts";
import { tabWord } from "#/formal/tabs/view-words.ts";
import { listed } from "#/scripts/repository.ts";

const names = tabNamesOf(controlled);
const { follows, refused } = controlledSetupOf(controlled);
const app = follows ? "an app that follows every request" : "an app that holds its value";

export const title = `Controlled Tabs as the playground's ${controlled} list, with ${listed(names)}, ${app} and ${refused ?? "no tab"} refusing a click`;

type Controlled = { value: unknown; focused: unknown; asked: unknown; refused: unknown };

export function state(vars: Controlled): string[] {
  const asked =
    vars.asked === nothingAsked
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
  if (action === "agentSets") {
    return to.asked === nothingAsked
      ? "an agent sets what the app holds, or a value the list keeps from the app"
      : `an agent sets ${tabWord(names, to.asked, "no tab")}`;
  }
  const onto = tabWord(names, to.focused, "no tab");
  if (action === "click") {
    if (to.focused === from.refused) return `you click ${onto}, which it refuses`;
    if (from.focused === to.focused) return `you click ${onto}, which has focus`;
  } else if (from.focused === to.focused) {
    return "you press a key";
  }
  return `you go to ${onto}`;
}
