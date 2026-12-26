import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the radio cards view";

export const title = "Tab and the arrow keys in a group of three cards, any of them disabled";

type Vars = { value: TlaValue; off: TlaValue; focus: TlaValue };

const states = {
  outsideNone: "The focus is outside, and no card is chosen",
  outside: "The focus is outside, and a card is chosen",
  chosen: "The focus is on the chosen card",
  other: "The focus is on a card that is not chosen",
} as const;

export function state({ value, focus }: Vars): string {
  const chosen = stringIn(value, where);
  const at = stringIn(focus, where);
  if (at === "none") return chosen === "none" ? states.outsideNone : states.outside;
  return at === chosen ? states.chosen : states.other;
}

const steps: Readonly<Record<string, string>> = {
  tab: "Tab",
  leave: "the focus goes out of the group",
  take_next: "an arrow key, and the app takes it",
  take_previous: "an arrow key, and the app takes it",
  refuse_next: "an arrow key, and the app refuses it",
  refuse_previous: "an arrow key, and the app refuses it",
};

export function step(action: string): string {
  if (action.startsWith("write_")) return "the app gives another value";
  if (action.startsWith("switch_")) return "a card is disabled or enabled";
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the radio cards model.`);
  return told;
}
