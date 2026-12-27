import { booleanIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the hold repeat view";

export const title = "A hold that createHoldRepeat repeats, with delay and interval given";

const waits: Readonly<Record<string, string>> = {
  none: "Held, and it runs no more",
  delay: "Held, and waiting for the delay after the first run",
  interval: "Held, and waiting for the interval between two runs",
};

const steps: Readonly<Record<string, string>> = {
  start: "the app begins a hold, and the callback runs",
  start_ending: "the app begins a hold, and the callback stops the hold as it runs",
  start_refused: "the app begins a hold, and onStart stops the hold before the callback runs",
  due: "the wait ends, and the callback runs again",
  due_ending: "the wait ends, and the callback stops the hold as it runs",
  due_restarting: "the wait ends, and the callback starts a new hold as it runs",
  stop: "the app ends any hold",
  option: "delay or interval comes or goes",
};

type Vars = { held: TlaValue; waiting: TlaValue };

export function state({ held, waiting }: Vars): string {
  if (!booleanIn(held, where)) return "Nothing is held";
  const told = waits[stringIn(waiting, where)];
  if (told === undefined) throw new Error(`${where} knows no such wait.`);
  return told;
}

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the hold repeat model.`);
  return told;
}
