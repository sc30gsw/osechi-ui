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
