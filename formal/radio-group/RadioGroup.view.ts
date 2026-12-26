import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the radio group view";

export const title =
  "Two radios and a card of one group, as the app and the user change what is chosen";

type Vars = { own: TlaValue; app: TlaValue; rule: TlaValue; ticked: TlaValue; owed: TlaValue };

const nameOf = (value: string) => (value === "none" ? "nothing" : value);

export function state({ own, app, rule, ticked, owed }: Vars): string {
  const held = stringIn(app, where) === "unset" ? own : app;
  const shown = nameOf(stringIn(ticked, where));
  const value = nameOf(stringIn(held, where));
  if (owed === true) return `Just pressed: the radios show ${shown}, the group has ${value}`;
  return rule === "disabled" ? `Radios disabled, on ${value}` : `On ${value}`;
}

const steps: Readonly<Record<string, string>> = {
  write: "the app gives another value",
  follow: "the app changes the group's rules",
  press: "is pressed",
  take: "is pressed, and the app takes it",
  refuse: "is pressed, and the app refuses it",
};

export function step(action: string): string {
  if (action === "look") return "the radios check the value";
  const [name, item] = action.split("_");
  const told = steps[name];
  if (told === undefined) throw new Error(`${action} is no action of the radio group model.`);
  return name === "write" || name === "follow" ? told : `${item} ${told}`;
}
