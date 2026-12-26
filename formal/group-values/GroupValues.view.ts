import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the group values view";

export const title =
  "One box of a group, beside a card, as the app and the user change the group's values";

type Vars = {
  own: TlaValue;
  app: TlaValue;
  rule: TlaValue;
  ticked: TlaValue;
  owed: TlaValue;
};

const states = {
  owed: "The box was just pressed, and will check the group's values again",
  disabled: "The box is disabled, by its group or because the group is full",
  ticked: "The box is ticked, and the group has its value",
  unticked: "The box is not ticked, and the group has room for its value",
} as const;

const listIn = (value: TlaValue) => Object.values(value as object).map(String);

const isNone = (value: TlaValue) => listIn(value)[0] === "none";

export function state({ own, app, rule, ticked, owed }: Vars): string {
  if (owed === true) return states.owed;
  const values = listIn(isNone(app) ? own : app);
  const isFull = rule === "limit" && values.length > 0 && !values.includes("a");
  if (rule === "disabled" || isFull) return states.disabled;
  return ticked === true ? states.ticked : states.unticked;
}

const rules: Readonly<Record<string, string>> = {
  free: "the app changes the group's rules",
  limit: "the app changes the group's rules",
  readOnly: "the app changes the group's rules",
  disabled: "the app disables the group",
};

const steps: Readonly<Record<string, string>> = {
  write: "the app gives other values",
  press: "is pressed",
  take: "is pressed",
  refuse: "is pressed",
};

const items: Readonly<Record<string, string>> = { a: "the box", c: "the card" };

export function step(action: string, _from: Vars, to: Vars): string {
  if (action === "look") return "the box checks the values";
  const [name, item] = action.split("_");
  if (name === "follow") return rules[stringIn(to.rule, where)];
  const told = steps[name];
  if (told === undefined) throw new Error(`${action} is no action of the group values model.`);
  return name === "write" ? told : `${items[item]} ${told}`;
}
