import {
  controlled,
  controlledSetupOf,
  tabNamesOf,
} from "#/apps/playground/src/sections/tabs-setups.ts";
import { noTab, nothingAsked } from "#/formal/tabs/setups.ts";
import { listed } from "#/scripts/repository.ts";

const names = tabNamesOf(controlled);
const { follows, refused } = controlledSetupOf(controlled);
const app = follows ? "an app that follows every request" : "an app that holds its value";

export const title = `Controlled Tabs as the playground's ${controlled} list, with ${listed(names)}, ${app} and ${refused ?? "no tab"} refusing a click`;

type Controlled = { value: unknown; focused: unknown; asked: unknown; refused: unknown };

export function state({ value, focused, asked }: Controlled): string {
  if (asked !== nothingAsked) return "The app has a request to hear";
  if (value === noTab) return "The app holds no tab";
  if (focused === noTab) return "The app holds a tab, and focus is on none";
  return focused === value
    ? "Focus is on the tab the app holds"
    : "Focus is on a tab the app does not hold";
}

export function step(action: string, from: Controlled, to: Controlled): string {
  if (action === "appSelectsNone") return "you press the app's Select none";
  if (action === "appHearsTheRequest") return "the app hears the request";
  if (action === "agentSets") {
    if (to.asked === nothingAsked) return "an agent sets what the app holds, or no tab";
    return to.asked === noTab ? "an agent asks for no tab" : "an agent asks for a tab";
  }
  if (action === "press") return "you press a key";
  if (to.focused === from.refused) return "you click the tab that refuses it";
  return from.focused === to.focused ? "you click the tab that has focus" : "you click a tab";
}
