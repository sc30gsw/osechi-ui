import type { TlaValue } from "#/scripts/formal/tla-value.ts";

type Vars = { on: TlaValue; playing: TlaValue; over: TlaValue };

export const title = "What starts, holds and stops a carousel that plays by itself";

export function state({ on, playing, over }: Vars): string {
  if (on !== true) return "Autoplay is off";
  if (playing !== true) return "The slides stand still";
  return over === true ? "The slides wait under the pointer" : "The slides move by themselves";
}

const steps: Readonly<Record<string, string>> = {
  wait: "the delay passes",
  pointerEnters: "the pointer enters",
  pointerLeaves: "the pointer leaves",
  tabIn: "Tab moves focus in",
  tabOut: "Tab moves focus out",
  pressNext: "Next is pressed",
  pressPlayControl: "the play control is pressed",
  callNext: "your code shows the next slide",
  callPlay: "your code calls play",
  callStop: "your code calls stop",
  switchAutoplay: "your code switches autoplay",
};

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the autoplay model.`);
  return told;
}
