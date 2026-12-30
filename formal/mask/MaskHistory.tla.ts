import { TLA } from "tla";
import {
  blurredField,
  caretLimit,
  editedField,
  emptyField,
  type MaskEdit,
  type MaskField,
  type MaskRules,
  type MaskStep,
  redoneField,
  undoneField,
  viewOfField,
} from "#/packages/primitives/src/internal-mask-decisions.ts";

type Raw = (1 | 2)[];

const width = 2;
const kept = 2;

let raw: Raw = [];
let focused = false;
let undone: Raw[] = [];
let redone: Raw[] = [];
let clears!: boolean;
let called: "none" | "change" | "complete" = "none";

const rulesNow = (): MaskRules => ({
  layoutOf: () => ({
    slots: [
      { kind: "token", pattern: /[12]/, optional: false },
      { kind: "literal", char: "-", optional: false },
      { kind: "token", pattern: /[12]/, optional: false },
    ],
    slotChar: "_",
  }),
  alwaysShowMask: false,
  showMaskOnFocus: true,
  autoClear: clears,
});

const textOf = (chars: Raw) => chars.join("");

const charsOf = (text: string) => text.split("").map(Number) as Raw;

const entryOf = (chars: Raw) => ({
  raw: textOf(chars),
  caret: caretLimit(viewOfField({ ...emptyField, raw: textOf(chars) }, rulesNow())),
});

const fieldNow = (): MaskField => ({
  raw: textOf(raw),
  focused,
  undo: undone.map(entryOf),
  redo: redone.map(entryOf),
});

const caretNow = () => caretLimit(viewOfField(fieldNow(), rulesNow()));

const become = (next: MaskField) => {
  const before = viewOfField(fieldNow(), rulesNow());
  const now = viewOfField(next, rulesNow());
  raw = charsOf(next.raw);
  focused = next.focused;
  undone = next.undo.map((entry) => charsOf(entry.raw));
  redone = next.redo.map((entry) => charsOf(entry.raw));
  if (now.raw === before.raw) called = "none";
  else called = now.complete && !before.complete ? "complete" : "change";
};

const isRaw = (chars: Raw, expected: Raw) => textOf(chars) === textOf(expected);

const isList = (entries: Raw[], expected: Raw[]) =>
  entries.length === expected.length && entries.every((entry, at) => isRaw(entry, expected[at]));

const edit = (asks: MaskEdit["asks"], expected: Raw) => {
  if (!focused) return;
  const caret = caretNow();
  const before = { raw, undone, redone };
  const field = fieldNow();
  const next = editedField(field, { start: caret, end: caret, asks }, caret, rulesNow());
  const after = next === undefined ? field : next.field;
  if (after.raw !== field.raw && undone.length === kept) return;
  become(after);
  if (!isRaw(raw, expected)) throw new Error("anEditGivesTheValueTheKeyAsksFor");
  const isSame = isRaw(raw, before.raw);
  if (!isList(undone, isSame ? before.undone : [...before.undone, before.raw])) {
    throw new Error("anEditKeepsTheValueBeforeIt");
  }
  if (!isList(redone, isSame ? before.redone : [])) {
    throw new Error("aNewEditForgetsWhatWasUndone");
  }
};

export const type = (char: 1 | 2) =>
  edit({ insert: String(char) }, raw.length === width ? raw : [...raw, char]);

export const backspace = () => edit("backward", raw.slice(0, -1));

const turn = (step: MaskStep | undefined, from: Raw[]) => {
  if (step === undefined) throw new Error("aKeptValueComesBack");
  become(step.field);
  if (!isRaw(raw, from[from.length - 1])) throw new Error("theLastKeptValueComesBack");
};

export const undo = () => {
  if (!focused || undone.length === 0) return;
  const before = { raw, undone, redone };
  turn(undoneField(fieldNow(), caretNow(), rulesNow()), undone);
  if (
    !isList(undone, before.undone.slice(0, -1)) ||
    !isList(redone, [...before.redone, before.raw])
  ) {
    throw new Error("undoAndRedoAreInverse");
  }
};

export const redo = () => {
  if (!focused || redone.length === 0) return;
  const before = { raw, undone, redone };
  turn(redoneField(fieldNow(), caretNow(), rulesNow()), redone);
  if (
    !isList(redone, before.redone.slice(0, -1)) ||
    !isList(undone, [...before.undone, before.raw])
  ) {
    throw new Error("undoAndRedoAreInverse");
  }
};

export const focus = () => {
  if (focused) return;
  become({ ...fieldNow(), focused: true });
};

export const blur = () => {
  if (!focused) return;
  const before = { raw, undone, redone };
  const left = blurredField(fieldNow(), rulesNow());
  become(left);
  if (left.focused !== false) throw new Error("aBlurEndsTheFocus");
  if (!isRaw(raw, clears && before.raw.length < width ? [] : before.raw)) {
    throw new Error("aBlurClearsOnlyAnUnfinishedValue");
  }
  if (!isList(undone, before.undone) || !isList(redone, before.redone)) {
    throw new Error("aBlurKeepsTheHistory");
  }
};

export const reset = () => become({ ...emptyField, focused });

export const theHistoryKeepsEachValueOnce = () => undone.length + redone.length <= kept;

export const anUnfinishedValueNeverOutlivesTheFocus = () =>
  !clears || focused || raw.length === 0 || raw.length === width;

type Before = { raw: Raw };

export const aCallTellsAChange = TLA.always(
  (before: Before) => (called !== "none") === !isRaw(raw, before.raw),
);

export const onCompleteRunsOnlyWhenTheLastSlotFills = TLA.always(
  (before: Before) =>
    (called === "complete") === (before.raw.length < width && raw.length === width),
);
