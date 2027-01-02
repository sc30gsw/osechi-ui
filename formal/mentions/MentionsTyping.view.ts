import { booleanIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

export const title =
  "A text of up to three pieces, each a space, @, J or the mention Jo, and the list that suggests Jo";

type MentionsTypingVars = {
  isTaken: TlaValue;
  text: TlaValue;
  suggests: TlaValue;
};

const where = "the MentionsTyping view";

export function state({ isTaken, text, suggests }: MentionsTypingVars) {
  const mentions = stringIn(text, where).split("M").length - 1;
  const app = booleanIn(isTaken, where) ? "The app takes edits" : "The app refuses edits";
  const list = booleanIn(suggests, where) ? "a list may open" : "the list stays away";
  return `${app}, ${mentions} ${mentions === 1 ? "mention" : "mentions"}, ${list}`;
}

const steps: Readonly<Record<string, string>> = {
  type: "you type a letter",
  erase: "you press Backspace",
  moveTo: "you put the caret somewhere",
  choose: "you choose the suggested name",
  escape: "you press Escape",
  leave: "you leave the field",
};

export function step(label: string): string {
  return stepWords(steps, label, where);
}
