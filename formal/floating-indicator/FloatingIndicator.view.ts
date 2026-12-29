import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

export const title = "What one FloatingIndicator does as its app chooses another target";

type FloatingIndicatorVars = {
  target: TlaValue;
  place: TlaValue;
  sliding: TlaValue;
  hidden: TlaValue;
};

const where = "the floating indicator view";

export function state(vars: FloatingIndicatorVars): string {
  if (stringIn(vars.target, where) === "none") return "No target, and no indicator";
  if (stringIn(vars.place, where) === "gone")
    return "The target is not drawn, nor is the indicator";
  if (vars.hidden === true) return "The indicator waits for the parent";
  return vars.sliding === true
    ? "The indicator slides to its target"
    : "The indicator lies on its target";
}

const steps: Readonly<Record<string, string>> = {
  aim: "the app chooses another target, or none",
  resize: "a target is resized, read less than a pixel off, or loses its box",
  reorder: "the children change, and with them the box of the target",
  finish: "the slide ends",
  finishStale: "a transition of a slide left behind ends",
  reveal: "the transition of the parent ends",
};

export function step(action: string): string {
  return stepWords(steps, action, where);
}
