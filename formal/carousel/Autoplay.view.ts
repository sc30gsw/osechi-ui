import type { TlaValue } from "#/scripts/formal/tla-value.ts";

type Vars = { on: TlaValue; playing: TlaValue; resumes: TlaValue; down: TlaValue; over: TlaValue };

export const title = "What starts, holds and stops a carousel that plays by itself";

export function state({ on, playing, resumes, down, over }: Vars): string {
  if (on !== true) return "Autoplay is off";
  if (resumes === true) {
    return down === true
      ? "The slides stand still while one is pressed"
      : "The slides stand still while one has focus";
  }
  if (playing !== true) return "The slides stand still";
  return over === true ? "The slides wait under the pointer" : "The slides move by themselves";
}

const steps: Readonly<Record<string, string>> = {
  wait: "the delay passes",
  pointerEnters: "the pointer enters",
  pointerLeaves: "the pointer leaves",
  pressSlide: "a slide is pressed",
  releaseSlide: "the press ends",
  tabToControl: "Tab moves focus to a control",
  tabToSlide: "Tab moves focus to a slide",
  tabOut: "Tab moves focus out",
  pressNext: "Next is pressed",
  pressPlayControl: "the play control is pressed",
  callPlay: "your code calls play",
  callStop: "your code calls stop",
  switchAutoplay: "your code switches autoplay",
};

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the autoplay model.`);
  return told;
}
