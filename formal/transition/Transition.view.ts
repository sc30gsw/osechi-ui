import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "What the child of one Transition shows as its app flips mounted";

type TransitionVars = {
  mounted: TlaValue;
  phase: TlaValue;
};

const childWords: Record<string, string> = {
  exited: "Gone",
  "pre-entering": "On the page in its out styles",
  entering: "Moving to its in styles",
  entered: "Shown",
  "pre-exiting": "Told to leave, in its out styles",
  exiting: "Moving to its out styles",
};

export function state(vars: TransitionVars): string {
  return childWords[stringIn(vars.phase, "the Transition view")];
}

export function step(action: string, from: TransitionVars): string {
  const turned = from.mounted === true ? "mounted is now true" : "mounted is now false";
  if (action === "toggle") return "the app flips mounted";
  if (action === "delayEnds") return "the delay ends";
  if (action === "settleAtOnce") return `${turned} and the duration is 0`;
  if (action === "firstFrame") return `${turned}, and a frame comes`;
  if (action === "secondFrame") return "the next frame comes";
  if (action === "durationEnds") return "the duration ends";
  if (action === "toggleEnterInstant") return "the enter duration is switched between 0 and more";
  if (action === "toggleExitInstant") return "the exit duration is switched between 0 and more";
  if (action === "toggleDelayed") return "the delays are switched on or off";
  throw new Error(`${action} is no action of the Transition model.`);
}
