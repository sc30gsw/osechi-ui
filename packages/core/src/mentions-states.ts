import type { MentionSpan, Range } from "#/src/mention-text.ts";

/** @public */
export type MentionSelectionState = "inside" | "boundary" | "partial" | "full";

/** @public */
export type MentionsChangeReasonType =
  | "input"
  | "paste"
  | "cut"
  | "mention-add"
  | "mention-remove"
  | "insert-text"
  | "undo"
  | "redo";

export function selectionStateOf(
  { inPlain }: MentionSpan,
  { start, end }: Range,
): MentionSelectionState | null {
  if (start === end) {
    if (start < inPlain.start || start > inPlain.end) return null;
    return start === inPlain.start || start === inPlain.end ? "boundary" : "inside";
  }
  if (start >= inPlain.end || end <= inPlain.start) return null;
  return start <= inPlain.start && end >= inPlain.end ? "full" : "partial";
}

const reasonOfInput: Readonly<Record<string, MentionsChangeReasonType>> = {
  insertFromPaste: "paste",
  deleteByCut: "cut",
  insertFromDrop: "insert-text",
  historyUndo: "undo",
  historyRedo: "redo",
};

export function reasonOf(
  inputType: string | undefined,
  removesAMention: boolean,
): MentionsChangeReasonType {
  const told = inputType === undefined ? undefined : reasonOfInput[inputType];
  return told ?? (removesAMention ? "mention-remove" : "input");
}

type Entry = { readonly value: string; readonly caret: number; readonly caretBefore: number };

export type History = {
  readonly entries: readonly Entry[];
  readonly at: number;
  readonly typedAt: number | undefined;
};

export type HistoryStep = { readonly value: string; readonly caret: number };

const mostEntries = 100;
const oneRun = 400;

export const historyFrom = (value: string, caret: number): History => ({
  entries: [{ value, caret, caretBefore: caret }],
  at: 0,
  typedAt: undefined,
});

export function onceRemembered(history: History, entry: Entry, typedAt?: number): History {
  const { entries, at } = history;
  const current = entries[at];
  if (current?.value === entry.value) return history;
  const isSameRun =
    typedAt !== undefined && history.typedAt !== undefined && typedAt - history.typedAt < oneRun;
  if (!isSameRun) {
    const kept = [...entries.slice(0, at + 1), entry].slice(-mostEntries);
    return { entries: kept, at: kept.length - 1, typedAt };
  }
  const before = entries.slice(0, at);
  if (before.at(-1)?.value === entry.value) {
    return { entries: before, at: at - 1, typedAt: undefined };
  }
  const caretBefore = current?.caretBefore ?? entry.caretBefore;
  return { entries: [...before, { ...entry, caretBefore }], at, typedAt };
}

export function onceCaughtUp(history: History, value: string, caret: number): History {
  return onceRemembered(history, { value, caret, caretBefore: caret });
}

export function stepIn(
  { entries, at }: History,
  way: "undo" | "redo",
): (HistoryStep & { readonly history: History }) | undefined {
  const to = way === "undo" ? at - 1 : at + 1;
  const entry = entries[to];
  if (to < 0 || entry === undefined) return undefined;
  return {
    value: entry.value,
    caret: way === "undo" ? (entries[at]?.caretBefore ?? entry.caret) : entry.caret,
    history: { entries, at: to, typedAt: undefined },
  };
}

const withoutAccents = (text: string): string =>
  text.normalize("NFD").replaceAll(/[\u0300-\u036F]/g, "");

export const matchable = (text: string, ignoresAccents: boolean): string =>
  (ignoresAccents ? withoutAccents(text) : text).toLowerCase();

export function answerInTheList(
  key: string,
  isShifted: boolean,
  hasSelected: boolean,
): "next" | "previous" | "submit" | "close" | undefined {
  if (key === "ArrowDown") return "next";
  if (key === "ArrowUp") return "previous";
  if (key === "Escape") return "close";
  const submits = key === "Enter" || (key === "Tab" && !isShifted);
  return submits && hasSelected ? "submit" : undefined;
}

export function answerToGhost(
  key: string,
  isShifted: boolean,
  isAtTheEnd: boolean,
): "submit" | "close" | undefined {
  if (key === "Escape") return "close";
  const submits =
    key === "Enter" || (key === "Tab" && !isShifted) || (key === "ArrowRight" && isAtTheEnd);
  return submits ? "submit" : undefined;
}
