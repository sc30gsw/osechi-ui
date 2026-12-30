import {
  indexToErase,
  onceMoved,
  placeOnceDropped,
  valuesOnceSubmitted,
} from "#/packages/core/src/multi-select-states.ts";

type Choice = "Apple" | "Banana" | "Acai";
type Letter = "p" | "b" | "c";
type Held =
  | "none"
  | "p"
  | "b"
  | "c"
  | "pb"
  | "pc"
  | "bp"
  | "bc"
  | "cp"
  | "cb"
  | "pbc"
  | "pcb"
  | "bpc"
  | "bcp"
  | "cpb"
  | "cbp";

const letters = { Apple: "p", Banana: "b", Acai: "c" } as const;
const disabled: Letter = "c";

let limited!: boolean;
let clears!: boolean;
let readOnly!: boolean;
let takes!: boolean;
let opened = false;
let held: Held = "none";
let typed: "none" | "a" = "none";

const most = () => (limited ? 2 : Number.POSITIVE_INFINITY);
const valuesOf = (written: Held) =>
  (written === "none" ? [] : written.split("")) as readonly Letter[];
const written = (values: readonly Letter[]) =>
  (values.length === 0 ? "none" : values.join("")) as Held;
const hold = (values: readonly Letter[]) => {
  if (takes) held = written(values);
};
const without = (values: readonly Letter[], out: Letter) => values.filter((each) => each !== out);

export const type = () => {
  if (readOnly) return;
  typed = "a";
  opened = true;
};

export const choose = (choice: Choice) => {
  const value = letters[choice];
  if (!opened || value === disabled) return;
  const before = valuesOf(held);
  const { values, change } = valuesOnceSubmitted(before, value, most());
  const isHeld = before.includes(value);
  const hasRoom = !limited || before.length < 2;
  if (change !== (isHeld ? "removed" : hasRoom ? "added" : "refused")) {
    throw new Error("aPressTakesTheValueOutOrAddsItWhileThereIsRoom");
  }
  const kept = without(before, value);
  const expected = isHeld ? kept : hasRoom ? [...kept, value] : before;
  if (written(values) !== written(expected)) throw new Error("aPressLeavesTheOtherValues");
  hold(values);
  if (clears && change !== "refused") typed = "none";
};

export const erase = () => {
  if (readOnly || typed !== "none") return;
  const before = valuesOf(held);
  const at = indexToErase(before, (value) => value === disabled);
  const last = without(before, disabled).at(-1);
  if (before[at] !== last) throw new Error("backspaceTakesTheLastEnabledValue");
  if (last !== undefined) hold(without(before, last));
};

export const removeByItsPill = (choice: Choice) => {
  const value = letters[choice];
  if (readOnly || value === disabled) return;
  hold(without(valuesOf(held), value));
};

export const moveBack = (choice: Choice) => {
  const before = valuesOf(held);
  const at = before.indexOf(letters[choice]);
  if (readOnly || at < 1) return;
  const moved = onceMoved(before, at, at - 1);
  if (moved[at - 1] !== letters[choice] || moved[at] !== before[at - 1]) {
    throw new Error("aMoveBackSwapsThePillWithTheOneBefore");
  }
  hold(moved);
  opened = false;
  typed = "none";
};

export const drop = (choice: Choice, onto: Choice, side: "before" | "after") => {
  const before = valuesOf(held);
  const from = before.indexOf(letters[choice]);
  const over = before.indexOf(letters[onto]);
  if (readOnly || from < 0 || over < 0 || from === over) return;
  const moved = onceMoved(before, from, placeOnceDropped(from, over, side));
  const landed = moved.indexOf(letters[choice]) - moved.indexOf(letters[onto]);
  if (landed !== (side === "before" ? -1 : 1)) throw new Error("aDroppedPillLandsBesideTheOther");
  if (written(without(moved, letters[choice])) !== written(without(before, letters[choice]))) {
    throw new Error("aDropKeepsTheOrderOfTheOthers");
  }
  hold(moved);
};

export const press = () => {
  if (!readOnly) opened = true;
};

export const escape = () => {
  if (opened) opened = false;
};

export const leave = () => {
  opened = false;
  typed = "none";
};

export const clear = () => {
  if (readOnly || held === "none") return;
  hold([]);
  typed = "none";
};

export const write = (next: "none" | "c" | "pbc") => {
  held = next;
};

export const aReadOnlyFieldStaysShutAndEmpty = () => !readOnly || (!opened && typed === "none");

export const noValueIsHeldTwice = () => {
  const values = valuesOf(held);
  return values.every((value, at) => values.indexOf(value) === at);
};
