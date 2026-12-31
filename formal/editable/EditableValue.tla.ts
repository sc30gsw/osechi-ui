import { TLA } from "tla";
import {
  cancelled,
  edited,
  type EditableAsk,
  type EditableNow,
  startOf,
  submitted,
} from "#/packages/core/src/editable-states.ts";

type Value = 0 | 1;
type ValueOrNone = -1 | Value;
type Keeper = "own" | "takes" | "refuses";
type Called = {
  onChange: ValueOrNone;
  onEditingChange: "none" | "true" | "false";
  commits: ValueOrNone;
  reverts: ValueOrNone;
};

const none = -1;

let valueKeeper!: Keeper;
let editingKeeper!: Keeper;
let locked!: boolean;
let value!: Value;
let editing!: boolean;
let start!: ValueOrNone;
let called: Called = { onChange: -1, onEditingChange: "none", commits: -1, reverts: -1 };

if (start !== (editing ? value : none)) process.exit();

const beQuiet = () => {
  called = { onChange: none, onEditingChange: "none", commits: none, reverts: none };
};

const now = (): EditableNow => ({
  value: String(value),
  editing,
  valueAtStart: start === none ? undefined : String(start),
});

const numberOf = (text: string | undefined): ValueOrNone => {
  if (text === undefined) return none;
  if (text === "0") return 0;
  if (text === "1") return 1;
  throw new Error("everyTextItAsksForIsAValue");
};

const remember = () => {
  start = numberOf(startOf(now()));
};

const ask = (next: Value) => {
  const told = valueKeeper === "own" && value === next ? none : next;
  if (valueKeeper !== "refuses") value = next;
  called = { ...called, onChange: told };
};

const answer = (asked: EditableAsk | undefined) => {
  if (asked === undefined) return;
  if ("reverts" in asked) {
    ask(numberOf(asked.reverts) as Value);
    called = { ...called, reverts: numberOf(asked.reverts) };
  }
  if ("commits" in asked) called = { ...called, commits: numberOf(asked.commits) };
  called = { ...called, onEditingChange: `${asked.editing}` };
  if (editingKeeper !== "refuses") editing = asked.editing;
  remember();
};

export const edit = () => {
  const starts = !locked && !editing;
  beQuiet();
  answer(edited(now(), locked));
  if (called.onEditingChange !== (starts ? "true" : "none")) {
    throw new Error("anUnlockedValueStartsAnEdit");
  }
};

const isLeft = (wasEditing: boolean) => {
  if (called.onEditingChange !== (wasEditing ? "false" : "none")) {
    throw new Error("anEditEndsWhenItIsAsked");
  }
};

export const submit = () => {
  const wasEditing = editing;
  beQuiet();
  answer(submitted(now(), locked));
  isLeft(wasEditing);
  if (called.commits !== (wasEditing ? value : none)) throw new Error("itCommitsTheValueItShows");
};

export const cancel = () => {
  const wasEditing = editing;
  const from = start;
  beQuiet();
  answer(cancelled(now(), locked));
  isLeft(wasEditing);
  if (called.reverts !== (wasEditing ? from : none)) {
    throw new Error("aCancelAsksForTheValueAtTheStart");
  }
};

export const set = (next: Value) => {
  beQuiet();
  ask(next);
};

export const setThenSubmit = (next: Value) => {
  if (!editing) return;
  beQuiet();
  ask(next);
  answer(submitted(now(), locked));
  if (called.commits !== value) throw new Error("itCommitsTheValueItShows");
};

export const lockFlip = () => {
  beQuiet();
  locked = !locked;
};

export const write = (next: Value) => {
  if (valueKeeper === "own" || value === next) return;
  beQuiet();
  value = next;
};

const appSets = (next: boolean) => {
  if (editingKeeper === "own" || editing === next) return;
  beQuiet();
  editing = next;
  remember();
};

export const appOpens = () => appSets(true);

export const appCloses = () => appSets(false);

export const itRemembersTheStartOnlyWhileItEdits = () => (start === none) === !editing;

export const anEditEndsInOneWay = () => called.commits === none || called.reverts === none;

type Before = { locked: boolean; value: Value; editing: boolean; start: ValueOrNone };

const isQuiet = () =>
  called.onChange === none &&
  called.onEditingChange === "none" &&
  called.commits === none &&
  called.reverts === none;

export const onlyAnEditIsCommittedOrReverted = TLA.always(
  (before: Before) => before.editing || (called.commits === none && called.reverts === none),
);

export const aCancelGivesTheStartBackUnlessTheAppRefuses = TLA.always(
  (before: Before) =>
    called.reverts === none || value === (valueKeeper === "refuses" ? before.value : before.start),
);

export const aLockedValueStartsNoEdit = TLA.always(
  (before: Before) => !before.locked || called.onEditingChange !== "true",
);

export const anEditStartsFromTheValueItShows = TLA.always(
  (before: Before) => before.editing || !editing || start === value,
);

export const theStartStaysWhileItEdits = TLA.always(
  (before: Before) => !before.editing || !editing || start === before.start,
);

export const anAppThatRefusesKeepsWhatItHolds = TLA.always(
  (before: Before) =>
    isQuiet() ||
    ((valueKeeper !== "refuses" || value === before.value) &&
      (editingKeeper !== "refuses" || editing === before.editing)),
);
