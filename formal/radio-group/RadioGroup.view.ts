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

const steps: Readonly<Record<string, string>> = {
  write: "the app gives another value",
  follow: "the app changes the group's rules",
  look: "the radios check the value",
};

export function step(action: string, from: Vars, to: Vars): string {
  if (["press", "take", "refuse"].includes(action)) {
    const isRadio = to.ticked !== from.ticked && to.ticked !== "none";
    return isRadio ? "a radio is pressed" : "the card is pressed";
  }
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the radio group model.`);
  return told;
}
