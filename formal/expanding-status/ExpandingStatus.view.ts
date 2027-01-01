import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords, wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the ExpandingStatus view";

export const title = "Whether the card of one ExpandingStatus is open, and where the focus is";

const requests: Readonly<Record<string, string>> = {
  none: "nothing is asked for",
  open: "the app is asked to open it",
  closed: "the app is asked to close it",
};

const places: Readonly<Record<string, string>> = {
  target: "the focus is on the target",
  card: "the focus is in the card",
  nowhere: "the focus is nowhere",
  elsewhere: "the focus is on another control of the page",
};

type Vars = { opened: TlaValue; asked: TlaValue; focus: TlaValue };

export function state({ opened, asked, focus }: Vars): string[] {
  return [
    opened === true ? "The card is open" : "The card is closed",
    wordsFor(requests, stringIn(asked, where), where),
    wordsFor(places, stringIn(focus, where), where),
  ];
}

const steps: Readonly<Record<string, string>> = {
  pressTarget: "you press the target",
  pressControl: "you press a control in the card",
  pressCard: "you press the card beside its controls",
  pressOutside: "you press the page outside",
  pressEscape: "you press Escape",
  goToTarget: "the focus goes to the target",
  goElsewhere: "the focus goes to another control of the page",
  take: "the app does what it was asked",
  refuse: "the app keeps its own state",
  write: "the app turns opened by itself",
};

export function step(action: string): string {
  return stepWords(steps, action, where);
}
