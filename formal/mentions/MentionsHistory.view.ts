import { booleanIn, numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

export const title =
  "The texts that undo and redo go through, for three texts and at most four kept";

type MentionsHistoryVars = {
  kept: TlaValue;
  at: TlaValue;
  isTyping: TlaValue;
  held: TlaValue;
};

const where = "the MentionsHistory view";

export function state({ kept, at, isTyping, held }: MentionsHistoryVars) {
  const texts = stringIn(kept, where);
  const place = numberIn(at, where);
  if (texts.charAt(place) !== stringIn(held, where)) return "The app wrote another text";
  if (booleanIn(isTyping, where)) return "You are typing";
  if (texts.length === 1) return "Nothing to undo or redo";
  if (place === 0) return "Only redo has a text";
  return place === texts.length - 1 ? "Only undo has a text" : "Undo and redo have a text";
}

const steps: Readonly<Record<string, string>> = {
  type: "you type",
  choose: "you choose a name or cut",
  pause: "you stop typing for a while",
  write: "the app writes a text",
  undo: "you undo",
  redo: "you redo",
};

export function step(label: string): string {
  return stepWords(steps, label, where);
}
