import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the radio cards view";

export const title = "Tab and the arrow keys in a group of three cards, any of them disabled";

type Vars = { value: TlaValue; off: TlaValue; focus: TlaValue };

export function state({ value, focus }: Vars): string {
  const chosen = stringIn(value, where);
  const at = stringIn(focus, where);
  const choice = chosen === "none" ? "nothing chosen" : `${chosen} chosen`;
  return at === "none" ? `Focus outside, ${choice}` : `Focus on ${at}, ${choice}`;
}

const steps: Readonly<Record<string, string>> = {
  tab: "Tab",
  leave: "the focus leaves",
  take_next: "Down or Right, and the app takes it",
  take_previous: "Up or Left, and the app takes it",
  refuse_next: "Down or Right, and the app refuses it",
  refuse_previous: "Up or Left, and the app refuses it",
};

export function step(action: string): string {
  if (action.startsWith("write_")) return "the app gives another value";
  if (action.startsWith("switch_")) return "a card is disabled or enabled";
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the radio cards model.`);
  return told;
}
