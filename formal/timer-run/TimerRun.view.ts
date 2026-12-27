import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the timer view";

export const title = "A timer that counts down from 3, as time passes and you press its buttons";

const steps: Readonly<Record<string, string>> = {
  mount: "the page shows it",
  wait: "time passes",
  tick: "its timeout runs",
  press_start: "you start it",
  press_pause: "you pause it",
  press_reset: "you reset it",
  press_restart: "you restart it",
  countdown_flip: "the page changes countdown",
  start_0: "the page changes startMs",
  start_3: "the page changes startMs",
  target_none: "the page changes targetMs",
  target_1: "the page changes targetMs",
  target_4: "the page changes targetMs",
  interval_1: "the page changes the interval",
  interval_2: "the page changes the interval",
};

const callbacks: Readonly<Record<string, string>> = {
  none: "",
  onTick: ", and onTick runs",
  onComplete: ", and onComplete runs",
  onTickThenOnComplete: ", and onTick then onComplete run",
};

const states: Readonly<Record<string, string>> = {
  idle: "At its start",
  running: "Running",
  paused: "Paused",
  completed: "Completed",
};

type TimerVars = { phase: TlaValue; called: TlaValue };

export function state({ phase, called }: TimerVars): string {
  return called === "unmounted" ? "Not on the page" : states[stringIn(phase, where)];
}

export function step(action: string, _from: TimerVars, to: TimerVars): string {
  const told = steps[action];
  const callback = callbacks[stringIn(to.called, where)];
  if (told === undefined || callback === undefined) {
    throw new Error(`${action} is no action of the timer model.`);
  }
  return `${told}${callback}`;
}
