import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "One Transition whose app holds mounted, with and without a delay";

type TransitionVars = {
  mounted: TlaValue;
  phase: TlaValue;
  stage: TlaValue;
};

const childWords: Record<string, string> = {
  exited: "gone",
  "pre-entering": "on the page in its out styles, before it moves",
  entering: "moving to its in styles",
  entered: "shown",
  "pre-exiting": "back in its out styles",
  exiting: "moving to its out styles",
};

const stageWords: Record<string, string> = {
  rest: "nothing",
  delay: "the delay",
  "at-once": "the end of this update",
  "first-frame": "the next frame",
  "second-frame": "the frame after",
  running: "the duration",
};

export function state(vars: TransitionVars): Record<string, string> {
  return {
    Mounted: vars.mounted === true ? "true" : "false",
    Child: childWords[stringIn(vars.phase, "the Transition view")],
    "Waits for": stageWords[stringIn(vars.stage, "the Transition view")],
  };
}

export function step(action: string, from: TransitionVars): string {
  if (action === "toggle") {
    return from.mounted === true ? "the app sets mounted to false" : "the app sets mounted to true";
  }
  if (action === "delayEnds") return "the delay ends";
  if (action === "settleAtOnce") return "the update ends [with a duration of 0]";
  if (action === "firstFrame") return "the browser draws a frame";
  if (action === "secondFrame") return "the browser draws the next frame";
  if (action === "durationEnds") return "the duration ends";
  if (action === "toggleEnterInstant") return "the enter duration is switched between 0 and more";
  if (action === "toggleExitInstant") return "the exit duration is switched between 0 and more";
  if (action === "toggleDelayed") return "the delays are switched on or off";
  throw new Error(`${action} is no action of the Transition model.`);
}
