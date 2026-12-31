import { TLA } from "tla";
import { valueAsked } from "#/packages/core/src/radio-group-states.ts";

type Radio = "a" | "b";
type Item = Radio | "c";
type Value = Item | "none";

let own!: Value;
let app!: Value | "unset";
let rule!: "free" | "readOnly" | "disabled";
let ticked!: Radio | "none";
let owed = false;

const isRadio = (item: Value): item is Radio => item === "a" || item === "b";

const radioOf = (value: Value) => (isRadio(value) ? value : "none");

const valueNow = (): Value => (app === "unset" ? own : app);

if (ticked !== radioOf(valueNow())) process.exit();

const settle = (before: Value) => {
  if (valueNow() !== before) ticked = radioOf(valueNow());
};

export const write = (next: Value | "unset") => {
  if (app === next) return;
  const before = valueNow();
  app = next;
  settle(before);
};

export const follow = (next: "free" | "readOnly" | "disabled") => {
  if (rule === next) return;
  rule = next;
};

const reaches = (item: Item) => !isRadio(item) || (rule !== "disabled" && ticked !== item);

const choose = (item: Item, hold: (value: Value) => void) => {
  const before = valueNow();
  if (isRadio(item)) {
    if (rule === "disabled") throw new Error("aDisabledGroupTakesNoPressOfARadio");
    ticked = item;
    owed = true;
  }
  const asked = valueAsked<Value>(item, { readOnly: rule === "readOnly" });
  if (asked !== undefined) hold(asked);
  settle(before);
  return before;
};

const isHeard = (item: Item, before: Value) => {
  if (valueNow() !== (rule === "readOnly" ? before : item)) {
    throw new Error("aPressChoosesItsOwnItemUnlessReadOnly");
  }
};

export const press = (item: Item) => {
  if (app !== "unset" || !reaches(item)) return;
  const before = choose(item, (value) => {
    own = value;
  });
  isHeard(item, before);
};

export const take = (item: Item) => {
  if (app === "unset" || !reaches(item)) return;
  const before = choose(item, (value) => {
    app = value;
  });
  isHeard(item, before);
};

export const refuse = (item: Item) => {
  if (app === "unset" || !reaches(item)) return;
  const before = choose(item, () => {});
  if (valueNow() !== before) throw new Error("aRefusedPressKeepsTheValue");
};

export const look = () => {
  if (!owed) return;
  owed = false;
  ticked = radioOf(valueNow());
};
TLA.fair(look);

export const aSettledGroupShowsItsValue = () => owed || ticked === radioOf(valueNow());

type Before = { own: Value; app: Value | "unset" };

export const theOwnValueWaitsWhileTheAppHolds = TLA.always(
  (before: Before) => before.app === "unset" || own === before.own,
);

const nothingIsOwed = () => !owed;

export const anOwedLookComes = TLA.leadsTo(() => !nothingIsOwed(), nothingIsOwed);
