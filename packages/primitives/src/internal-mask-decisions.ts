import {
  firstToken,
  isFilled,
  lastToken,
  maskedOf,
  type MaskLayout,
  type MaskSlots,
  rawFitting,
  rawReadFrom,
  settledLayout,
  takesAt,
  tokensBefore,
  withSlotsHidden,
  withSlotsShown,
} from "#/src/internal-mask.ts";

type MaskEntry = { readonly raw: string; readonly caret: number };

export type MaskField = {
  readonly raw: string;
  readonly focused: boolean;
  readonly editedSinceFocus: boolean;
  readonly undo: readonly MaskEntry[];
  readonly redo: readonly MaskEntry[];
};

export type MaskRules = {
  readonly layoutOf: (raw: string) => MaskLayout;
  readonly alwaysShowMask: boolean;
  readonly showMaskOnFocus: boolean;
  readonly autoClear: boolean;
};

export type MaskView = {
  readonly slots: MaskSlots;
  readonly raw: string;
  readonly masked: string;
  readonly display: string;
  readonly complete: boolean;
  /** Whether an edit left it complete: an empty field with only optional slots is, once erased. */
  readonly completed: boolean;
};

export type Selection = { readonly start: number; readonly end: number };

/** The characters around the caret. `caret` is its place, beside a literal, while the mask is the same. */
type MaskChange = { readonly before: string; readonly after: string; readonly caret?: number };

export type MaskEdit = MaskChange | undefined;

export type MaskStep = { readonly field: MaskField; readonly caret: number };

const historyLimit = 100;

export const emptyField: MaskField = Object.freeze({
  raw: "",
  focused: false,
  editedSinceFocus: false,
  undo: Object.freeze([]),
  redo: Object.freeze([]),
});

function showsSlots(field: MaskField, raw: string, rules: MaskRules): boolean {
  return (
    rules.alwaysShowMask ||
    (field.focused && (rules.showMaskOnFocus || (field.editedSinceFocus && raw !== "")))
  );
}

export function viewOfField(field: MaskField, rules: MaskRules): MaskView {
  const layout = rules.layoutOf(field.raw);
  const raw = rawFitting(field.raw, layout.slots);
  const masked = raw === "" ? "" : maskedOf(raw, layout.slots);
  const complete = isFilled(masked, layout.slots);
  return {
    slots: layout.slots,
    raw,
    masked,
    display: showsSlots(field, raw, rules)
      ? withSlotsShown(masked, layout)
      : withSlotsHidden(masked, layout.slots),
    complete,
    completed: complete && (raw !== "" || field.editedSinceFocus),
  };
}

export function caretLimit(view: MaskView): number {
  return view.masked.length || firstToken(view.slots);
}

export function clampedCaret(caret: number, view: MaskView): number {
  const limit = caretLimit(view);
  return caret > limit || caret < firstToken(view.slots) ? limit : caret;
}

function spliced(view: MaskView, selection: Selection, inserted = ""): MaskChange {
  return {
    before: view.raw.slice(0, tokensBefore(view.slots, selection.start)).concat(inserted),
    after: view.raw.slice(tokensBefore(view.slots, selection.end)),
  };
}

export function insertedText(
  view: MaskView,
  selection: Selection,
  text: string,
  rules: Pick<MaskRules, "layoutOf">,
): MaskChange {
  const replacesAll =
    tokensBefore(view.slots, selection.start) === 0 &&
    tokensBefore(view.slots, selection.end) >= view.raw.length;
  const leading = maskedOf("", view.slots).charAt(0);
  const carriesLiterals =
    text.length > 1 && replacesAll && leading !== "" && text.startsWith(leading);
  if (!carriesLiterals) return spliced(view, selection, text);
  const read = (slots: MaskSlots) => rawReadFrom(text, slots);
  return spliced(view, selection, read(settledLayout(rules.layoutOf, read, view.slots).slots));
}

export function typedKey(view: MaskView, selection: Selection, text: string): MaskEdit {
  const start = Math.min(selection.start, view.masked.length);
  const slot = firstToken(view.slots, start);
  if (!takesAt(view.slots, slot, text.charAt(0))) return undefined;
  return spliced(view, { start: slot, end: Math.max(selection.end, start) }, text);
}

function erasedSelection(view: MaskView, selection: Selection): MaskChange {
  return { ...spliced(view, selection), caret: selection.start };
}

export function erasedBackward(view: MaskView, selection: Selection): MaskEdit {
  if (selection.start !== selection.end) return erasedSelection(view, selection);
  const slot = lastToken(view.slots, selection.start - 1);
  return slot === -1 ? undefined : erasedSelection(view, { start: slot, end: slot + 1 });
}

export function erasedToStart(view: MaskView, selection: Selection): MaskEdit {
  if (selection.start !== selection.end) return erasedSelection(view, selection);
  return erasedSelection(view, { start: 0, end: selection.start });
}

export function erasedForward(view: MaskView, selection: Selection): MaskEdit {
  if (selection.start !== selection.end) return erasedSelection(view, selection);
  const slot = firstToken(view.slots, selection.start);
  if (slot >= view.masked.length) return undefined;
  return { ...spliced(view, { start: slot, end: slot + 1 }), caret: selection.start };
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

function fillsInAll(before: string, after: string, caret: number, inputType: string): boolean {
  const byFillIn = inputType === "" || inputType === "insertReplacementText";
  return byFillIn && caret === after.length && !after.startsWith(before);
}

export function changeBetween(
  before: string,
  after: string,
  caret: number,
  inputType: string,
): TextChange {
  if (fillsInAll(before, after, caret, inputType)) {
    return { start: 0, end: before.length, inserted: after };
  }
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

export function changedText(
  view: MaskView,
  change: TextChange,
  inputType: string,
  rules: Pick<MaskRules, "layoutOf">,
): MaskChange {
  if (change.inserted !== "") return insertedText(view, change, change.inserted, rules);
  if (tokensBefore(view.slots, change.start) !== tokensBefore(view.slots, change.end)) {
    return spliced(view, change);
  }
  const kept = erasedSelection(view, { start: change.start, end: change.start });
  if (inputType === "deleteContentBackward") {
    return erasedBackward(view, { start: change.end, end: change.end }) ?? kept;
  }
  if (inputType === "deleteContentForward") {
    return erasedForward(view, { start: change.start, end: change.start }) ?? kept;
  }
  return kept;
}

type History = Pick<MaskField, "undo" | "redo">;

function movedTo(entry: MaskEntry, history: History, focused: boolean, rules: MaskRules): MaskStep {
  const view = viewOfField({ ...emptyField, raw: entry.raw }, rules);
  return {
    field: {
      raw: view.raw,
      focused,
      editedSinceFocus: true,
      undo: history.undo,
      redo: history.redo,
    },
    caret: Math.min(entry.caret, caretLimit(view)),
  };
}

function entryAfter(change: MaskChange, now: MaskView, rules: MaskRules): MaskEntry {
  const text = change.before + change.after;
  const fitting = (slots: MaskSlots) => rawFitting(text, slots);
  const raw = fitting(settledLayout(rules.layoutOf, fitting, now.slots).slots);
  const { slots } = rules.layoutOf(raw);
  const sameText = maskedOf(text, slots) === maskedOf(text, now.slots);
  return {
    raw,
    caret: (sameText ? change.caret : undefined) ?? maskedOf(change.before, slots).length,
  };
}

export function editedField(
  field: MaskField,
  edit: MaskChange,
  caret: number,
  rules: MaskRules,
): MaskStep {
  const now = viewOfField(field, rules);
  const entry = { raw: now.raw, caret };
  const undo = field.undo.concat(entry).slice(-historyLimit);
  const next = entryAfter(edit, now, rules);
  const step = movedTo(next, { undo, redo: [] }, field.focused, rules);
  return step.field.raw === entry.raw ? { field, caret: step.caret } : step;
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
    editedSinceFocus: false,
    undo: field.undo,
    redo: field.redo,
  };
}

export function arrowTarget(view: MaskView, caret: number, forward: boolean): number | undefined {
  if (forward) {
    const next = caret + 1;
    if (view.slots[next]?.kind !== "literal") return undefined;
    return Math.min(firstToken(view.slots, next), view.display.length);
  }
  const slot = lastToken(view.slots, caret - 1);
  return slot === -1 || slot === caret - 1 ? undefined : slot + 1;
}
