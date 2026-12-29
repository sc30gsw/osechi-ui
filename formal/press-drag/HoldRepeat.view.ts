import { booleanIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords, wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the hold repeat view";

export const title = "A hold that createHoldRepeat repeats, with delay and interval given";

const waits: Readonly<Record<string, string>> = {
  none: "Held, and it runs no more",
  delay: "Held, and waiting for the delay after the first run",
  interval: "Held, and waiting for the interval between two runs",
};

const steps: Readonly<Record<string, string>> = {
  start: "the app begins a hold, and the callback runs",
  startEnding: "the app begins a hold, and the callback stops the hold as it runs",
  startRefused: "the app begins a hold, and onStart stops the hold before the callback runs",
  due: "the wait ends, and the callback runs again",
  dueEnding: "the wait ends, and the callback stops the hold as it runs",
  dueRestarting: "the wait ends, and the callback starts a new hold as it runs",
  stop: "the app ends any hold",
  option: "delay or interval comes or goes",
};

type Vars = { held: TlaValue; waiting: TlaValue };

export function state({ held, waiting }: Vars): string {
  if (!booleanIn(held, where)) return "Nothing is held";
  return wordsFor(waits, stringIn(waiting, where), where);
}

export function step(action: string): string {
  return stepWords(steps, action, where);
}
