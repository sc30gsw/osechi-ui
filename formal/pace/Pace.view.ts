import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the pace view";

export const title = "When a debounced callback with leading and no maxWait runs";

type Vars = { phase: TlaValue; ran: TlaValue; gone: TlaValue };

const holds: Readonly<Record<string, string>> = {
  idle: "It is quiet",
  cooling: "The delay runs and no call waits",
  queued: "The delay runs and a call waits for it to end",
  surplus: "The delay runs and holds a call that it will drop",
};

export function state({ phase, gone }: Vars): string {
  if (gone === true) return "Its owner is disposed";
  const held = holds[stringIn(phase, where)];
  if (held === undefined) throw new Error("The pace model has no such phase.");
  return held;
}

const steps: Readonly<Record<string, string>> = {
  call: "your code asks for a run",
  callThatThrows: "your code asks for a run and the callback throws",
  tick: "time passes",
  quietEnds: "the delay ends",
  quietEndsAndThrows: "the delay ends and the callback throws",
  limitEnds: "maxWait ends",
  flush: "your code asks for the held run now",
  cancel: "your code drops the held run",
  switchLeading: "leading changes",
  leave: "its owner is disposed",
};

export function step(action: string, _: Vars, to: Vars): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the pace model.`);
  return to.ran === true && !action.endsWith("Throws") ? `${told}, and your function runs` : told;
}
