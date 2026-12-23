import { booleanIn, numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the timers view";

export const title = "What createInterval waits for and says as it is started, stopped and retimed";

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

const valueNames: Readonly<Record<string, string>> = {
  interval: ", active is",
  idle: ", idle is",
};

type Vars = {
  hook: TlaValue;
  delay: TlaValue;
  left: TlaValue;
  value: TlaValue;
  called: TlaValue;
  gone: TlaValue;
};

export function state({ hook, delay, left, value, gone }: Vars): string {
  if (gone === true) return "Disposed, nothing waits";
  const units = numberIn(left, where);
  const waiting = units === 0 ? "Nothing waits" : `${units} left of a wait`;
  const named = valueNames[stringIn(hook, where)];
  const held = named === undefined ? "" : `${named} ${booleanIn(value, where)}`;
  return `${waiting}, the delay is ${numberIn(delay, where)}${held}`;
}

export function step(action: string, _from: Vars, to: Vars): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the timers model.`);
  return to.called === true ? `${told} (the callback runs)` : told;
}
