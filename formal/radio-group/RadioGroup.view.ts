import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the radio group view";

export const title =
  "Two radios and a card of one group, as the app and the user change what is chosen";

type Vars = { own: TlaValue; app: TlaValue; rule: TlaValue; ticked: TlaValue; owed: TlaValue };

const states = {
  owed: "A radio was just pressed, and will check the group's value again",
  disabled: "The radios are disabled by their group",
  radio: "A radio is chosen",
  card: "The card is chosen",
  none: "Nothing is chosen",
} as const;

export function state({ own, app, rule, owed }: Vars): string {
  if (owed === true) return states.owed;
  if (rule === "disabled") return states.disabled;
  const value = stringIn(stringIn(app, where) === "unset" ? own : app, where);
  if (value === "none") return states.none;
  return value === "c" ? states.card : states.radio;
}

export function step(action: string): string {
  if (action === "look") return "the radios check the value";
  const [name, item] = action.split("_");
  if (name === "write") return "the app gives another value";
  if (name === "follow") return "the app changes the group's rules";
  if (!["press", "take", "refuse"].includes(name))
    throw new Error(`${action} is no action of the radio group model.`);
  return item === "c" ? "the card is pressed" : "a radio is pressed";
}
