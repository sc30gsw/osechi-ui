import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords, wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the TableOfContents view";

export const title = "What one TableOfContents shows as the page scrolls and changes";

const lists: Readonly<Record<string, string>> = {
  none: "The list is empty",
  a: "The list shows one heading",
  b: "The list shows one heading",
  ab: "The list shows both headings",
};

const marks = [
  "no control is active",
  "the first control is active",
  "the second control is active",
];

type Vars = { read: TlaValue; shown: TlaValue; active: TlaValue };

export function state({ read, shown, active }: Vars): string[] {
  const list = wordsFor(lists, stringIn(shown, where), where);
  return [read === true ? list : `${list}, from initialData`, marks[numberIn(active, where)]];
}

const steps: Readonly<Record<string, string>> = {
  firstRead: "the headings are read for the first time",
  reinitialize: "the app asks for the headings to be read again",
  scroll: "the other heading comes to the top of the window",
  appearA: "heading a comes onto the page",
  appearB: "heading b comes onto the page",
  leaveA: "heading a leaves the page",
  leaveB: "heading b leaves the page",
  pressFirst: "you press the first control",
  pressSecond: "you press the second control",
};

export function step(action: string): string {
  return stepWords(steps, action, where);
}
