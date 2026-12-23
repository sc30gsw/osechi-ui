import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the scroll into view view";

export const title = "One scroll of createScrollIntoView that takes two frames";

const phases: Readonly<Record<string, string>> = {
  idle: "Not scrolling",
  running: "Scrolling",
  stopping: "Scrolling until the next frame",
};

const steps: Readonly<Record<string, string>> = {
  scroll: "scrollIntoView is called",
  scrollAtOnce: "scrollIntoView is called with no duration",
  frame: "a frame passes",
  userScrolls: "the user turns the wheel or moves a finger",
  cancel: "cancel is called",
  switchCancelable: "cancelable is switched",
};

const callbacks: Readonly<Record<string, string>> = {
  none: "",
  onScrollFinish: ", and onScrollFinish runs",
  onScrollCancel: ", and onScrollCancel runs",
};

type Vars = { phase: TlaValue; progress: TlaValue; cancelable: TlaValue; called: TlaValue };

export function state({ phase, progress, cancelable }: Vars): string[] {
  const told = phases[stringIn(phase, where)];
  if (told === undefined) throw new Error(`${where} knows no such phase.`);
  return [
    `${told}, after ${numberIn(progress, where)} of 2 frames`,
    cancelable === true ? "The user can stop it" : "The user cannot stop it",
  ];
}

export function step(action: string, _from: Vars, to: Vars): string {
  const told = steps[action];
  const callback = callbacks[stringIn(to.called, where)];
  if (told === undefined || callback === undefined) {
    throw new Error(`${action} is no action of the scroll into view model.`);
  }
  return `${told}${callback}`;
}
