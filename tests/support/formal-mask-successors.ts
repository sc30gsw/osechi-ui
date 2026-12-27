import {
  arrowTarget,
  blurredField,
  caretLimit,
  changeBetween,
  clampedCaret,
  editedField,
  editOfChange,
  emptyField,
  type MaskEdit,
  type MaskField,
  type MaskRules,
  type MaskStep,
  redoneField,
  textBefore,
  undoneField,
  viewOfField,
} from "#/packages/primitives/src/internal-mask-decisions.ts";
import { layoutFor } from "#/packages/primitives/src/internal-mask.ts";
import type { MaskFormatOptions } from "#/packages/primitives/src/types.ts";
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

function rulesOf(options: MaskFormatOptions, autoClear = false): MaskRules {
  return {
    layoutOf: (raw) => layoutFor(options, raw),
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

const maskEditKernel = { editedField };

export function maskEditSuccessors(vars: Vars, kernel = maskEditKernel): Successor[] {
  const rules = rulesOf({ mask: ["(", /1/, "-", /[12]/] });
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
  const after = (label: string, edit: MaskEdit, refused: Vars = vars): Successor => {
    const step = kernel.editedField(field, edit, start, rules);
    if (step === undefined) return { label, to: refused };
    const { caret } = step;
    return { label, to: { raw: charsOf(step.field.raw), start: caret, end: caret } };
  };
  const asked = (label: string, asks: MaskEdit["asks"]) => after(label, { ...selection, asks });
  const browserErases = (label: string, from: number, inputType: string): Successor => {
    const text = view.display.slice(0, from) + view.display.slice(end);
    const change = changeBetween(textBefore(view, text, from, inputType), text, from);
    const refused = { ...vars, start: change.start, end: change.end };
    return after(label, editOfChange(change, inputType), refused);
  };
  const arrow = (label: string, forward: boolean): Successor => {
    const native = Math.min(Math.max(start + (forward ? 1 : -1), 0), view.display.length);
    return at(label, arrowTarget(view, start, forward) ?? native);
  };

  return [
    ...chars.map((char) => asked(`type_${char}`, { insert: char })),
    asked("paste", { insert: "12" }),
    asked("backspace", "backward"),
    asked("deleteKey", "forward"),
    asked("eraseToStart", "toStart"),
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
  const rules = rulesOf({ mask: [/[12]/, "-", /[12]/] }, clears);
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
  const reached = (label: string, next: MaskField): Successor => {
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
        called: now.raw === before.raw ? "none" : told,
      },
    };
  };
  const edits = (label: string, asks: MaskEdit["asks"]): Successor[] => {
    const step = kernel.editedField(field, { start: caret, end: caret, asks }, caret, rules);
    const next = step?.field ?? field;
    return next.raw !== field.raw && field.undo.length === kept ? [] : [reached(label, next)];
  };
  const turns = (label: string, step: MaskStep | undefined): Successor[] =>
    step ? [reached(label, step.field)] : [];
  const reset = reached("reset", { ...emptyField, focused: field.focused });

  if (!field.focused) return [reached("focus", { ...field, focused: true }), reset];
  return [
    ...chars.flatMap((char) => edits(`type_${char}`, { insert: char })),
    ...edits("backspace", "backward"),
    ...turns("undo", undoneField(field, caret, rules)),
    ...turns("redo", redoneField(field, caret, rules)),
    reached("blur", blurredField(field, rules)),
    reset,
  ];
}
