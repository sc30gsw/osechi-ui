import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the countdown view";
const invalid = -2;

export const title = "A countdown from 3 or to a date, as time passes and its options change";

const steps: Readonly<Record<string, string>> = {
  mount: "the page shows it",
  wait: "time passes",
  tick: "its timer fires",
  start: "you set it running",
  stop: "you pause it",
  reset: "you put it back",
  changeTarget: "the page changes the date",
  changeFrom: "the page changes countStart",
  changeInterval: "the page changes the interval",
};

const callbacks: Readonly<Record<string, string>> = {
  none: "",
  onTick: ", and onTick runs",
  onComplete: ", and onComplete runs",
  onTickThenOnComplete: ", and onTick then onComplete run",
};

type CountdownVars = {
  target: TlaValue;
  count: TlaValue;
  running: TlaValue;
  completed: TlaValue;
  called: TlaValue;
};

export function state({ target, count, running, completed, called }: CountdownVars): string {
  if (called === "unmounted") return "Not on the page";
  if (running === true) return "Counting down";
  if (numberIn(target, where) === invalid) return "Stopped by an invalid date";
  if (numberIn(count, where) > 0) return "Stopped with time left";
  return completed === true ? "At 0, completed" : "At 0, not completed";
}

export function step(action: string, _from: CountdownVars, to: CountdownVars): string {
  const told = steps[action.split("(")[0]];
  const callback = callbacks[stringIn(to.called, where)];
  if (told === undefined || callback === undefined) {
    throw new Error(`${action} is no action of the countdown model.`);
  }
  return `${told}${callback}`;
}
