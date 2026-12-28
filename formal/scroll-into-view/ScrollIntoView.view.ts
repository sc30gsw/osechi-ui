import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the scroll into view view";

export const title = "What ends a scroll of createScrollIntoView";

const phases: Readonly<Record<string, string>> = {
  idle: "Not scrolling",
  running: "Scrolling",
  stopping: "Scrolling until the next frame",
};

const steps: Readonly<Record<string, string>> = {
  startScroll: "scrollIntoView is called",
  startAtOnce: "scrollIntoView is called with no duration",
  nextFrame: "a frame passes",
  userScrolls: "the user turns the wheel or moves a finger [while cancelable]",
  cancelScroll: "cancel is called",
  switchCancelable: "cancelable is switched",
};

const callbacks: Readonly<Record<string, string>> = {
  none: "",
  onScrollFinish: ", and onScrollFinish runs",
  onScrollCancel: ", and onScrollCancel runs",
};

type Vars = { phase: TlaValue; called: TlaValue };

export function state({ phase }: Vars): string {
  const told = phases[stringIn(phase, where)];
  if (told === undefined) throw new Error(`${where} knows no such phase.`);
  return told;
}

export function step(action: string, _from: Vars, to: Vars): string {
  const told = steps[action];
  const callback = callbacks[stringIn(to.called, where)];
  if (told === undefined || callback === undefined) {
    throw new Error(`${action} is no action of the scroll into view model.`);
  }
  return `${told}${callback}`;
}
