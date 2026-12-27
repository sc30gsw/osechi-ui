import {
  arrowTarget,
  blurredField,
  caretLimit,
  changeBetween,
  changedText,
  clampedCaret,
  editedField,
  emptyField,
  erasedBackward,
  erasedForward,
  erasedToStart,
  insertedText,
  type MaskEdit,
  type MaskField,
  type MaskRules,
  type MaskStep,
  redoneField,
  textBefore,
  typedKey,
  undoneField,
  viewOfField,
} from "#/packages/primitives/src/internal-mask-decisions.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import {
  booleanIn,
  numberIn,
  numbersIn,
  type TlaValue,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

const editWhere = "MaskEdit";
const historyWhere = "MaskHistory";
const kept = 2;
const chars = ["1", "2"] as const;

function rulesOf(leading: string, autoClear = false): MaskRules {
  const literal = (char: string) => ({ kind: "literal", char, optional: false }) as const;
  const token = { kind: "token", pattern: /[12]/, optional: false } as const;
  return {
    layoutOf: () => ({
      slots: [...leading.split("").map(literal), token, literal("-"), token],
      slotChar: "_",
    }),
    alwaysShowMask: false,
    showMaskOnFocus: true,
    autoClear,
  };
}

function rawIn(value: TlaValue, where: string): string {
  return numbersIn(value, where).join("");
}

function charsOf(raw: string): number[] {
  return raw.split("").map(Number);
}

export const maskEditKernel = { erasedBackward };

export function maskEditSuccessors(vars: Vars, kernel = maskEditKernel): Successor[] {
  const rules = rulesOf("(");
  const raw = rawIn(vars.raw, editWhere);
  const start = numberIn(vars.start, editWhere);
  const end = numberIn(vars.end, editWhere);
  const field: MaskField = { ...emptyField, raw, focused: true };
  const view = viewOfField(field, rules);
  const selection = { start, end };
  const at = (label: string, caret: number): Successor => ({
    label,
    to: { ...vars, start: caret, end: caret },
  });
  const after = (label: string, edit: MaskEdit): Successor => {
    if (edit === undefined) return { label, to: vars };
    const step = editedField(field, edit, start, rules);
    const { caret } = step;
    return { label, to: { raw: charsOf(step.field.raw), start: caret, end: caret } };
  };
  const browserErases = (label: string, from: number, inputType: string): Successor => {
    const text = view.display.slice(0, from) + view.display.slice(end);
    const change = changeBetween(textBefore(view, text, from, inputType), text, from);
    return after(label, changedText(view, change, inputType, rules));
  };
  const arrow = (label: string, forward: boolean): Successor => {
    const native = Math.min(Math.max(start + (forward ? 1 : -1), 0), view.display.length);
    return at(label, arrowTarget(view, start, forward) ?? native);
  };

  return [
    ...chars.map((char) => after(`type_${char}`, typedKey(view, selection, char))),
    after("paste", insertedText(view, selection, "12", rules)),
    after("backspace", kernel.erasedBackward(view, selection)),
    after("deleteKey", erasedForward(view, selection)),
    after("eraseToStart", erasedToStart(view, selection)),
    ...(start < end ? [browserErases("cut", start, "deleteByCut")] : []),
    ...(start === end && start > 0
      ? [browserErases("phoneBackspace", start - 1, "deleteContentBackward")]
      : []),
    ...(start === end
      ? [
          arrow("arrowRight", true),
          arrow("arrowLeft", false),
          at("click", clampedCaret(start, view)),
        ]
      : []),
  ];
}

const maskHistoryKernel = { editedField };

export function maskHistorySuccessors(vars: Vars, kernel = maskHistoryKernel): Successor[] {
  const clears = booleanIn(vars.clears, historyWhere);
  const rules = rulesOf("", clears);
  const entriesIn = (value: TlaValue) => {
    if (!Array.isArray(value)) throw new Error(`${historyWhere}: the model holds no history.`);
    return value.map((entry) => {
      const raw = rawIn(entry, historyWhere);
      return { raw, caret: caretLimit(viewOfField({ ...emptyField, raw }, rules)) };
    });
  };
  const field: MaskField = {
    ...emptyField,
    raw: rawIn(vars.raw, historyWhere),
    focused: booleanIn(vars.focused, historyWhere),
    undo: entriesIn(vars.undone),
    redo: entriesIn(vars.redone),
  };
  const before = viewOfField(field, rules);
  const caret = caretLimit(before);
  const selection = { start: caret, end: caret };
  const reached = (label: string, next: MaskField, called?: string): Successor => {
    const now = viewOfField(next, rules);
    const told = now.complete && !before.complete ? "complete" : "change";
    return {
      label,
      to: {
        raw: charsOf(next.raw),
        focused: next.focused,
        undone: next.undo.map(({ raw }) => charsOf(raw)),
        redone: next.redo.map(({ raw }) => charsOf(raw)),
        clears,
        called: called ?? (now.raw === before.raw ? "none" : told),
      },
    };
  };
  const edits = (label: string, edit: MaskEdit): Successor[] => {
    if (edit === undefined) return [reached(label, field)];
    if (edit.before + edit.after !== field.raw && field.undo.length === kept) return [];
    return [reached(label, kernel.editedField(field, edit, caret, rules).field)];
  };
  const turns = (label: string, step: MaskStep | undefined): Successor[] =>
    step ? [reached(label, step.field)] : [];
  const reset = reached("reset", { ...emptyField, focused: field.focused }, "change");

  if (!field.focused) return [reached("focus", { ...field, focused: true }), reset];
  return [
    ...chars.flatMap((char) => edits(`type_${char}`, typedKey(before, selection, char))),
    ...edits("backspace", erasedBackward(before, selection)),
    ...turns("undo", undoneField(field, caret, rules)),
    ...turns("redo", redoneField(field, caret, rules)),
    reached("blur", blurredField(field, rules)),
    reset,
  ];
}
