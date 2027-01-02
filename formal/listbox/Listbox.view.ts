import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the listbox view";

export const title =
  "One option of a Listbox, beside another, as the app, the user and the search change it";

type Vars = {
  own: TlaValue;
  app: TlaValue;
  rule: TlaValue;
  shown: TlaValue;
};

const states = {
  hiddenChosen: "The search hides the option, and it stays chosen",
  hidden: "The search hides the option, and it is not chosen",
  disabled: "The option is disabled, by its list or because the list is full",
  chosen: "The option is chosen, and has its tick",
  open: "The option is not chosen, and can be",
} as const;

const listIn = (value: TlaValue) => Object.values(value as object).map(String);

const isNone = (value: TlaValue) => listIn(value)[0] === "none";

export function state({ own, app, rule, shown }: Vars): string {
  const values = listIn(isNone(app) ? own : app);
  const isChosen = values.includes("a");
  if (shown === "c") return isChosen ? states.hiddenChosen : states.hidden;
  const isFull = rule === "limit" && values.length > 0 && !isChosen;
  if (rule === "disabled" || isFull) return states.disabled;
  return isChosen ? states.chosen : states.open;
}

const searches: Readonly<Record<string, string>> = {
  both: "the search is cleared",
  a: "the search finds this option alone",
  c: "the search finds the other option alone",
};

const steps: Readonly<Record<string, string>> = {
  write: "the app gives other values",
  press: "an option is pressed",
  take: "an option is pressed",
  pressAll: "the keys for all options are pressed",
  takeAll: "the keys for all options are pressed",
};

export function step(action: string, _from: Vars, to: Vars): string {
  if (action === "search") return searches[stringIn(to.shown, where)];
  if (action === "follow") {
    return to.rule === "disabled"
      ? "the app disables the list"
      : "the app changes the list's rules";
  }
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the Listbox model.`);
  return told;
}
