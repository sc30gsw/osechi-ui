import { TLA } from "tla";
import { isOverTheMost, valuesOnceAsked } from "#/packages/core/src/listbox-states.ts";

type Item = "a" | "c";
type List = [] | ["a"] | ["c"] | ["a", "c"] | ["c", "a"];
type Rule = "free" | "limit" | "readOnly" | "disabled";
type Shown = "both" | "a" | "c";
type Name = "none" | "empty" | "a" | "c" | "a_c" | "c_a";

const limit = 1;

let own!: List;
let app!: List | ["none"];
let rule!: Rule;
let shown!: Shown;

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

const isSame = (one: readonly string[], other: readonly string[]) =>
  one.length === other.length && one.every((each, at) => each === other[at]);

const isShown = (item: Item) => shown === "both" || shown === item;

const most = () => (rule === "limit" ? limit : Infinity);

const isStill = () => rule === "readOnly" || rule === "disabled";

const isFull = (list: readonly Item[]) => rule === "limit" && list.length >= limit;

const canTake = (list: readonly Item[], item: Item) => {
  const isOver = isOverTheMost(list, item, most());
  if (isOver !== (isFull(list) && !has(list, item))) {
    throw new Error("AFullListTakesNoOtherValueAndGivesUpItsOwn");
  }
  return isShown(item) && !isOver;
};

export const write = (name: Name) => {
  const next = listNamed(name);
  if (isSame(app, next)) return;
  app = next;
};

export const follow = (next: Rule) => {
  if (rule === next) return;
  rule = next;
};

export const search = (next: Shown) => {
  if (shown === next) return;
  shown = next;
};

const without = (list: readonly Item[], item: Item) => list.filter((each) => each !== item);

const added = (list: readonly Item[], item: Item): readonly Item[] => [...list, item];

const listOnce = (asked: readonly Item[]): readonly Item[] => {
  const list = valueNow();
  const next = valuesOnceAsked(list, asked, { isShown, most: most() });
  if (list.some((item) => !isShown(item) && !has(next, item))) {
    throw new Error("AValueThatTheSearchHidesStaysChosen");
  }
  if (next.length > list.length && next.length > most()) {
    throw new Error("AChoiceNeverGrowsPastTheLimit");
  }
  return next;
};

const afterAPress = (item: Item): List => {
  const list = valueNow();
  const expected = has(list, item) ? without(list, item) : added(list, item);
  const next = listOnce(expected);
  if (!isSame(next, expected)) throw new Error("APressFlipsItsOwnOptionAlone");
  return [...next] as List;
};

const afterAll = (): List => {
  const list = valueNow();
  const takes = (["a", "c"] as const).filter((item) => canTake(list, item));
  const isEveryOneChosen = takes.every((item) => has(list, item));
  const seen = list.filter(isShown);
  const asked = isEveryOneChosen
    ? seen.filter((item) => !takes.includes(item))
    : [...seen, ...takes.filter((item) => !has(list, item))];
  return [...listOnce(asked)] as List;
};

const canPress = (item: Item) => !isStill() && canTake(valueNow(), item);

export const press = (item: Item) => {
  if (appHolds() || !canPress(item)) return;
  own = afterAPress(item);
};

export const take = (item: Item) => {
  if (!appHolds() || !canPress(item)) return;
  app = afterAPress(item);
};

export const pressAll = () => {
  if (appHolds() || isStill()) return;
  own = afterAll();
};

export const takeAll = () => {
  if (!appHolds() || isStill()) return;
  app = afterAll();
};

type Before = { own: List; app: List | ["none"]; rule: Rule };

export const theOwnValueWaitsWhileTheAppHolds = TLA.always(
  (before: Before) => before.app[0] === "none" || isSame(own, before.own),
);

export const aStillListKeepsItsOwnValue = TLA.always(
  (before: Before) =>
    (before.rule !== "readOnly" && before.rule !== "disabled") || isSame(own, before.own),
);
