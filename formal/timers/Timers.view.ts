import { numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the timers view";

export const title = "What an interval waits for as it is started, stopped and given a new length";

const steps: Readonly<Record<string, string>> = {
  start: "it is asked to begin",
  stop: "it is asked to end",
  toggle: "it is asked to flip",
  changeDelay: "the delay changes",
  act: "the user does something",
  wait: "one unit of time passes",
  waitAndStartInTheCallback: "the wait ends, and the callback asks it to begin",
  waitAndStopInTheCallback: "the wait ends, and the callback asks it to end",
  dispose: "its owner goes away",
};

type Vars = { hook: TlaValue; left: TlaValue; value: TlaValue; called: TlaValue; gone: TlaValue };

const units = ["Nothing waits", "One unit is left", "Two units are left"] as const;

export function state({ hook, left, value, gone }: Vars): string {
  if (gone === true) return "Its owner is gone";
  const waiting = units[numberIn(left, where)];
  if (hook !== "idle") return waiting;
  return `${waiting}, and the user is ${value === true ? "idle" : "active"}`;
}

export function step(action: string, _from: Vars, to: Vars): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the timers model.`);
  return to.called === true ? `${told} (the callback runs)` : told;
}
