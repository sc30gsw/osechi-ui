import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

const where = "the Tour view";

export const title = "What one Tour shows as you go through it";

type Vars = {
  mode: TlaValue;
  active: TlaValue;
  step: TlaValue;
  beacon: TlaValue;
  count: TlaValue;
};

const stepNumber = (value: TlaValue) => Number(value) + 1;

export function state({ mode, active, step, beacon, count }: Vars): string[] {
  if (active !== true) return ["The tour is off"];
  if (stringIn(mode, where) === "beacon") {
    return beacon === "none" ? ["The beacons show"] : [`Step ${stepNumber(beacon)} shows`];
  }
  return Number(step) < Number(count)
    ? [`Step ${stepNumber(step)} shows`]
    : ["Nothing shows, for the step is gone"];
}

const steps: Readonly<Record<string, string>> = {
  start: "the app starts the tour",
  stop: "the app ends the tour",
  next: "you press Next, or Close on the last step",
  back: "you press Back",
  dismiss: "you press Skip or Escape",
  arrowNext: "you press the arrow key that goes on",
  arrowBack: "you press the arrow key that goes back",
  pressFirstBeacon: "you press the first beacon",
  pressSecondBeacon: "you press the second beacon",
  appWritesTheLastStep: "the app goes to the last step",
  targetComes: "the target of the second step comes onto the page",
  targetLeaves: "the target of the second step leaves the page",
  lastStepLeaves: "the last step leaves the tour",
  lastStepComes: "the last step comes back",
};

export function step(action: string): string {
  return stepWords(steps, action, where);
}
