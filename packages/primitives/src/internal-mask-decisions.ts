import {
  afterLast,
  cellsOf,
  charsIn,
  charsRead,
  firstToken,
  isFilled,
  lastToken,
  type MaskedValue,
  maskedValue,
  type MaskLayout,
  type MaskSlots,
  movedBehind,
  placedIn,
  readInserted,
  readSettled,
  textFrom,
  textOf,
  withSlotsHidden,
  withSlotsShown,
} from "#/src/internal-mask.ts";
import type { MaskFormatOptions } from "#/src/types.ts";

type MaskEntry = { readonly raw: string; readonly caret: number };

export type MaskField = {
  readonly raw: string;
  readonly focused: boolean;
  readonly undo: readonly MaskEntry[];
  readonly redo: readonly MaskEntry[];
};

export type MaskRules = Pick<MaskFormatOptions, "transform"> & {
  readonly layoutOf: (raw: string) => MaskLayout;
  readonly alwaysShowMask: boolean;
  readonly showMaskOnFocus: boolean;
  readonly autoClear: boolean;
};

export type MaskView = MaskedValue & {
  readonly display: string;
  /** What shows without focus. */
  readonly resting: string;
  readonly complete: boolean;
};

export type Selection = { readonly start: number; readonly end: number };

/** What a user asks for at a selection. At a caret, `backward` and `forward` erase one character. */
export type MaskEdit = Selection & {
  readonly asks: "backward" | "forward" | "toStart" | { readonly insert: string };
};

export type MaskStep = { readonly field: MaskField; readonly caret: number };

const historyLimit = 100;

export const emptyField: MaskField = Object.freeze({
  raw: "",
  focused: false,
  undo: Object.freeze([]),
  redo: Object.freeze([]),
});

export function viewOfField(field: MaskField, rules: MaskRules): MaskView {
  const value = maskedValue(field.raw, rules.layoutOf);
  const all = withSlotsShown(value);
  const resting = rules.alwaysShowMask ? all : withSlotsHidden(value);
  return {
    ...value,
    display: field.focused && (rules.showMaskOnFocus || value.raw !== "") ? all : resting,
    resting,
    complete: isFilled(value.cells, value.slots),
  };
}

export function caretLimit(view: MaskView): number {
  return view.cells.length;
}

export function clampedCaret(caret: number, view: MaskView): number {
  const limit = caretLimit(view);
  return caret > limit || caret < firstToken(view.slots) ? limit : caret;
}

type EditRange = Selection & { readonly caret?: number };

function rangeOf(view: MaskView, edit: MaskEdit): EditRange | undefined {
  const limit = caretLimit(view);
  const start = Math.min(edit.start, limit);
  const end = Math.min(edit.end, limit);
  if (typeof edit.asks !== "string" || edit.start !== edit.end) return { start, end };
  if (edit.asks === "toStart") return { start: 0, end, caret: firstToken(view.slots) };
  if (edit.asks === "backward") {
    const slot = lastToken(view.slots, start - 1);
    return slot === -1 ? undefined : { start: slot, end: slot + 1 };
  }
  const slot = firstToken(view.slots, edit.start);
  return slot >= limit ? undefined : { start: slot, end: slot + 1, caret: edit.start };
}

type Spliced = {
  readonly raw: string;
  readonly wanted: string;
  readonly caret: number;
  readonly inserted: string;
};

function changeStart(before: string, slots: MaskSlots, inSameMask: number | undefined): number {
  return inSameMask ?? cellsOf(before, slots).length;
}

function splicedIn(
  slots: MaskSlots,
  view: MaskView,
  range: EditRange,
  insert: ((from: number) => ReturnType<typeof readInserted>) | undefined,
): Spliced | undefined {
  const isSameMask = slots === view.slots;
  const chars = charsIn(view.cells, view.slots);
  const kept = chars.filter(({ slot }) => slot >= range.end);
  const before = placedIn(slots, textFrom(chars.filter(({ slot }) => slot < range.start)));
  const from = changeStart(textFrom(before), slots, isSameMask ? range.start : undefined);
  const read = insert?.(from) ?? { placed: "", unplaced: "" };
  const wanted = read.placed + read.unplaced;
  if (insert && wanted === "") return undefined;
  const inserted = placedIn(slots, read.placed, afterLast(before));
  const target = afterLast(inserted, afterLast(before));
  const behind = isSameMask ? kept : placedIn(slots, textFrom(kept), afterLast(before));
  return {
    raw: textFrom([...before, ...inserted, ...movedBehind(slots, behind, target)]),
    wanted: textFrom(before) + wanted + textFrom(kept),
    inserted: read.placed,
    caret:
      (isSameMask ? range.caret : undefined) ??
      (inserted.length > 0 ? firstToken(slots, target) : Math.max(from, firstToken(slots))),
  };
}

function splicedBy(view: MaskView, edit: MaskEdit, rules: MaskRules): MaskEntry | undefined {
  const range = rangeOf(view, edit);
  if (range === undefined) return undefined;
  const text = typeof edit.asks === "string" ? undefined : charsRead(edit.asks.insert, rules);
  const spliced = readSettled(rules.layoutOf, view.slots, (slots) =>
    splicedIn(
      slots,
      view,
      range,
      text && ((from) => readInserted(text, { slots, slotChar: view.slotChar }, from)),
    ),
  );
  return text && spliced?.inserted === "" ? undefined : spliced;
}

function movedTo(
  entry: MaskEntry,
  history: Pick<MaskField, "undo" | "redo">,
  focused: boolean,
  rules: MaskRules,
): MaskStep {
  const view = viewOfField({ ...emptyField, raw: entry.raw }, rules);
  return {
    field: { raw: view.raw, focused, undo: history.undo, redo: history.redo },
    caret: Math.min(entry.caret, caretLimit(view)),
  };
}

/** The field after an edit of what `view` shows, or `undefined` when the edit has nothing to do. */
export function editedField(
  field: MaskField,
  edit: MaskEdit,
  caret: number,
  rules: MaskRules,
  view: MaskView = viewOfField(field, rules),
): MaskStep | undefined {
  const next = splicedBy(view, edit, rules);
  if (next === undefined) return undefined;
  const entry = { raw: viewOfField(field, rules).raw, caret };
  const undo = field.undo.concat(entry).slice(-historyLimit);
  const step = movedTo(next, { undo, redo: [] }, field.focused, rules);
  return step.field.raw === entry.raw ? { field, caret: step.caret } : step;
}

export function rawOfText(text: string, rules: MaskRules): string {
  const edit = { start: 0, end: 0, asks: { insert: text } };
  return editedField(emptyField, edit, 0, rules)?.field.raw ?? "";
}

function commonStart(left: string, right: string): number {
  const shorter = Math.min(left.length, right.length);
  const differs = left.split("").findIndex((char, index) => char !== right.charAt(index));
  return differs === -1 ? shorter : Math.min(differs, shorter);
}

function reversed(text: string): string {
  return text.split("").toReversed().join("");
}

type TextChange = Selection & { readonly inserted: string };

export function textBefore(
  view: MaskView,
  after: string,
  caret: number,
  inputType: string,
): string {
  const byFillIn = inputType === "" || inputType === "insertReplacementText";
  const fillsIn = byFillIn && caret === after.length && !after.startsWith(view.display);
  return fillsIn ? textOf(view.cells, view.slotChar) : view.display;
}

export function changeBetween(before: string, after: string, caret: number): TextChange {
  const kept = commonStart(reversed(before), reversed(after.slice(caret)));
  const start = commonStart(
    before.slice(0, before.length - kept),
    after.slice(0, after.length - kept),
  );
  return {
    start,
    end: before.length - kept,
    inserted: after.slice(start, after.length - kept),
  };
}

/** The edit that a browser made without a key, by what it changed in the text. */
export function editOfChange(change: TextChange, inputType: string): MaskEdit {
  if (change.inserted !== "") {
    return { start: change.start, end: change.end, asks: { insert: change.inserted } };
  }
  const erasesOne = change.end - change.start === 1;
  if (erasesOne && inputType === "deleteContentBackward") {
    return { start: change.end, end: change.end, asks: "backward" };
  }
  if (erasesOne && inputType === "deleteContentForward") {
    return { start: change.start, end: change.start, asks: "forward" };
  }
  return { start: change.start, end: change.end, asks: "backward" };
}

export function undoneField(
  field: MaskField,
  caret: number,
  rules: MaskRules,
): MaskStep | undefined {
  const entry = field.undo.at(-1);
  if (entry === undefined) return undefined;
  const history = {
    undo: field.undo.slice(0, -1),
    redo: field.redo.concat({ raw: field.raw, caret }),
  };
  return movedTo(entry, history, field.focused, rules);
}

export function redoneField(
  field: MaskField,
  caret: number,
  rules: MaskRules,
): MaskStep | undefined {
  const entry = field.redo.at(-1);
  if (entry === undefined) return undefined;
  const history = {
    undo: field.undo.concat({ raw: field.raw, caret }),
    redo: field.redo.slice(0, -1),
  };
  return movedTo(entry, history, field.focused, rules);
}

export function blurredField(field: MaskField, rules: MaskRules): MaskField {
  return {
    raw: rules.autoClear && !viewOfField(field, rules).complete ? "" : field.raw,
    focused: false,
    undo: field.undo,
    redo: field.redo,
  };
}

export function arrowTarget(view: MaskView, caret: number, forward: boolean): number | undefined {
  if (forward) {
    const next = caret + 1;
    const target = Math.min(firstToken(view.slots, next), view.display.length);
    return target > next ? target : undefined;
  }
  const slot = lastToken(view.slots, caret - 1);
  return slot === -1 || slot === caret - 1 ? undefined : slot + 1;
}
