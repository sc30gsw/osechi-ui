import { TLA } from "tla";
import { type GroupRules, isLocked, valuesAfter } from "#/packages/core/src/group-values-states.ts";

type Item = "a" | "c";
type List = [] | ["a"] | ["c"] | ["a", "c"] | ["c", "a"];
type Rule = "free" | "limit" | "readOnly" | "disabled";
type Name = "none" | "empty" | "a" | "c" | "a_c" | "c_a";

const limit = 1;

let own!: List;
let app!: List | ["none"];
let rule!: Rule;
let ticked!: boolean;
let owed = false;

const listNamed = (name: Name): List | ["none"] => {
  if (name === "none") return ["none"];
  if (name === "a") return ["a"];
  if (name === "c") return ["c"];
  if (name === "a_c") return ["a", "c"];
  if (name === "c_a") return ["c", "a"];
  return [];
};

const appHolds = () => app[0] !== "none";

const valueNow = (): readonly Item[] => (app[0] === "none" ? own : app);

const has = (list: readonly Item[], item: Item) => list.includes(item);

if (ticked !== has(valueNow(), "a")) process.exit();

const rulesNow = (): GroupRules => ({
  disabled: rule === "disabled",
  readOnly: rule === "readOnly",
  maxSelectedValues: rule === "limit" ? limit : undefined,
});

const isSame = (one: readonly string[], other: readonly string[]) =>
  one.length === other.length && one.every((each, at) => each === other[at]);

export const write = (name: Name) => {
  const next = listNamed(name);
  if (isSame(app, next)) return;
  app = next;
  ticked = has(valueNow(), "a");
};

export const follow = (next: Rule) => {
  if (rule === next) return;
  rule = next;
};

const isFull = (list: readonly Item[], item: Item) =>
  rule === "limit" && !has(list, item) && list.length >= limit;

const reaches = (item: Item) => {
  if (item !== "a") return true;
  const list = valueNow();
  const locked = isLocked(list, item, rulesNow());
  if (locked !== (rule === "disabled" || isFull(list, item))) {
    throw new Error("aBoxIsLockedInADisabledOrAFullGroupAlone");
  }
  return !locked;
};

const expectedAfter = (list: readonly Item[], item: Item) => {
  if (rule === "readOnly" || isFull(list, item)) return list;
  return has(list, item) ? list.filter((each) => each !== item) : [...list, item];
};

const listAfter = (item: Item): List => {
  const list = valueNow();
  const next = valuesAfter(list, item, rulesNow());
  if (!isSame(next, expectedAfter(list, item))) {
    throw new Error("aPressFlipsItsOwnItemAloneWithinTheRules");
  }
  return [...next] as List;
};

const toggle = (item: Item, before: readonly Item[]) => {
  owed = owed || item === "a";
  if (item === "a") ticked = !ticked;
  if (!isSame(valueNow(), before)) ticked = has(valueNow(), "a");
};

export const press = (item: Item) => {
  if (appHolds() || !reaches(item)) return;
  const before = valueNow();
  own = listAfter(item);
  toggle(item, before);
};

export const take = (item: Item) => {
  if (!appHolds() || !reaches(item)) return;
  const before = valueNow();
  app = listAfter(item);
  toggle(item, before);
};

export const refuse = (item: Item) => {
  if (!appHolds() || !reaches(item)) return;
  toggle(item, valueNow());
};

export const look = () => {
  if (!owed) return;
  owed = false;
  ticked = has(valueNow(), "a");
};
TLA.fair(look);

export const aSettledBoxShowsTheValue = () => owed || ticked === has(valueNow(), "a");

type Before = { own: List; app: List | ["none"] };

export const theOwnValueWaitsWhileTheAppHolds = TLA.always(
  (before: Before) => before.app[0] === "none" || isSame(own, before.own),
);

const nothingIsOwed = () => !owed;

export const anOwedLookComes = TLA.leadsTo(() => !nothingIsOwed(), nothingIsOwed);
