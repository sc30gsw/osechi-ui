import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the group values view";

export const title =
  "The values of one group with a box and a card, as its app and its user change them";

type Vars = {
  own: TlaValue;
  app: TlaValue;
  rule: TlaValue;
  ticked: TlaValue;
  owed: TlaValue;
};

const names: Readonly<Record<string, string>> = { a: "the box", c: "the card" };

const rules: Readonly<Record<string, string>> = {
  free: "takes any number of values",
  limit: "takes one value at most",
  readOnly: "is read-only",
  disabled: "is disabled",
};

const listIn = (value: TlaValue) => Object.values(value as object).map(String);

function valuesIn(value: TlaValue): string {
  const list = listIn(value);
  return list.length === 0 ? "nothing" : list.map((item) => names[item]).join(", then ");
}

const isNone = (value: TlaValue) => listIn(value)[0] === "none";

export function state({ own, app, rule, ticked, owed }: Vars): Record<string, string> {
  return {
    Value: isNone(app) ? `its own: ${valuesIn(own)}` : `the app's: ${valuesIn(app)}`,
    Rule: `the group ${rules[stringIn(rule, where)]}`,
    Box: `${ticked === true ? "ticked" : "not ticked"}${owed === true ? ", and will check the value again" : ""}`,
  };
}

const steps: Readonly<Record<string, string>> = {
  press: "is pressed",
  take: "is pressed, and the app takes the new values",
  refuse: "is pressed, and the app keeps its values",
};

export function step(action: string, _from: Vars, to: Vars): string {
  if (action === "look") return "the box checks the value";
  const [name, item] = action.split("_");
  if (name === "write") return isNone(to.app) ? "the app drops its values" : "the app gives values";
  if (name === "follow") return `the group ${rules[stringIn(to.rule, where)]}`;
  const told = steps[name];
  if (told === undefined) throw new Error(`${action} is no action of the group values model.`);
  return `${names[item]} ${told}`;
}
