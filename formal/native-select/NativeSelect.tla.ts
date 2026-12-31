import { TLA } from "tla";
import { optionToShow } from "#/packages/core/src/native-select-states.ts";

type Text = "a" | "b";
type Option = { text: Text; disabled: boolean };
type ListName = "none" | "a" | "aOff" | "a_b" | "b_a" | "aOff_b";

const on = (text: Text): Option => ({ text, disabled: false });
const off = (text: Text): Option => ({ text, disabled: true });

const listOf = (name: ListName): Option[] => {
  if (name === "a") return [on("a")];
  if (name === "aOff") return [off("a")];
  if (name === "a_b") return [on("a"), on("b")];
  if (name === "b_a") return [on("b"), on("a")];
  if (name === "aOff_b") return [off("a"), on("b")];
  return [];
};

let page: "live" | "left" = "live";
let value!: Text | "none";
let options!:
  | []
  | [{ text: "a"; disabled: boolean }]
  | [{ text: "a"; disabled: boolean }, { text: "b"; disabled: false }]
  | [{ text: "b"; disabled: false }, { text: "a"; disabled: false }];
let shows!: 0 | 1 | 2;
let owed = false;

const placeOf = (text: Text | "none") => options.findIndex((option) => option.text === text) + 1;

const firstEnabled = () => options.findIndex((option) => !option.disabled) + 1;

const placeFor = (shown: number) =>
  optionToShow(
    value === "none" ? undefined : value,
    options.map(({ text, disabled }) => ({ value: text, disabled })),
    shown - 1,
  ) + 1;

if (shows !== placeFor(firstEnabled())) process.exit();

const show = (place: number) => {
  shows = place as 0 | 1 | 2;
};

const settle = () => {
  const before = shows;
  show(placeFor(shows));
  if (value === "none" && shows !== before) throw new Error("aDroppedValueLeavesTheLastChoice");
  if (value !== "none" && placeOf(value) !== 0 && shows !== placeOf(value)) {
    throw new Error("aHeldValueShowsAfterEverySettledStepButAReset");
  }
  if (value !== "none" && placeOf(value) === 0 && shows !== (firstEnabled() || before)) {
    throw new Error("aValueNoOptionHasShowsTheFirstEnabledOption");
  }
};

const restsOnItsValue = () => {
  if (owed || value === "none") return;
  if (shows !== (placeOf(value) || firstEnabled() || shows)) {
    throw new Error("aHeldValueShowsAfterEverySettledStepButAReset");
  }
};

export const write = (held: Text | "none") => {
  if (value === held) return;
  value = held;
  if (page === "live") settle();
};

const choose = (text: Text, isTaken: boolean) => {
  const place = placeOf(text);
  if (page !== "live" || place === 0 || place === shows || options[place - 1]?.disabled) return;
  show(place);
  owed = true;
  if (isTaken) value = text;
  restsOnItsValue();
};

export const take = (text: Text) => choose(text, true);

export const refuse = (text: Text) => choose(text, false);

const give = (name: ListName) => {
  options = listOf(name) as typeof options;
  owed = true;
};

export const remake = (name: ListName) => {
  if (page !== "live") return;
  give(name);
  show(firstEnabled());
  restsOnItsValue();
};

const isSame = (list: readonly Option[]) =>
  list.every(
    ({ text, disabled }, at) => options[at]?.text === text && options[at]?.disabled === disabled,
  );

export const edit = (name: Exclude<ListName, "none">) => {
  const list = listOf(name);
  if (page !== "live" || shows === 0 || options.length !== list.length || isSame(list)) return;
  give(name);
  restsOnItsValue();
};

export const resetTheForm = () => {
  if (page !== "live") return;
  show(firstEnabled());
};

export const look = () => {
  if (!owed) return;
  owed = false;
  settle();
};
TLA.fair(look);

export const leave = () => {
  if (page !== "live") return;
  page = "left";
  owed = false;
};

export const aSelectThatLeftOwesNothing = () => page === "live" || !owed;

export const itShowsAnOptionItHas = () => shows <= options.length;

type Before = { page: "live" | "left"; shows: number };

export const aSelectThatLeftIsNotWritten = TLA.always(
  (before: Before) => before.page === "live" || shows === before.shows,
);

const nothingIsOwed = () => !owed;

export const anOwedLookComes = TLA.leadsTo(() => !nothingIsOwed(), nothingIsOwed);
