import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords, wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the NavLink view";

export const title = "Whether the nested links of one NavLink are open, as it is pressed";

const requests: Readonly<Record<string, string>> = {
  none: "nothing is asked for",
  open: "the app is asked to open them",
  closed: "the app is asked to close them",
};

type Vars = { disabled: TlaValue; opened: TlaValue; asked: TlaValue };

export function state({ disabled, opened, asked }: Vars): string[] {
  return [
    opened === true ? "The nested links are open" : "The nested links are closed",
    disabled === true ? "the link is disabled" : wordsFor(requests, stringIn(asked, where), where),
  ];
}

const steps: Readonly<Record<string, string>> = {
  click: "you press the link",
  preventedClick: "you press the link, and onClick prevents the default",
  space: "you press Space",
  heldSpace: "you hold Space down, and the key repeats",
  preventedSpace: "you press Space, and onKeyDown prevents the default",
  take: "the app does what it was asked",
  refuse: "the app keeps its own state",
  write: "the app turns opened by itself",
  switchDisabled: "disabled is switched",
};

export function step(action: string): string {
  return stepWords(steps, action, where);
}
