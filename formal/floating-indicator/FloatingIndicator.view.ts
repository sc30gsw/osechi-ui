import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "Where one FloatingIndicator sits as its app chooses another target";

type FloatingIndicatorVars = {
  target: TlaValue;
  place: TlaValue;
  sliding: TlaValue;
  hidden: TlaValue;
};

const spots: Readonly<Record<string, string>> = {
  left: "the left",
  beside: "the left, less than a pixel off",
  right: "the right",
  wide: "the right, larger",
};

const where = "the floating indicator view";

export function state(vars: FloatingIndicatorVars): Record<string, string> {
  const place = stringIn(vars.place, where);
  return {
    Target: stringIn(vars.target, where),
    Indicator:
      vars.hidden === true
        ? "waits for the parent"
        : place === "gone"
          ? "not shown"
          : `${vars.sliding === true ? "slides to" : "at"} ${spots[place] ?? place}`,
  };
}

const steps: Readonly<Record<string, string>> = {
  aim: "the app chooses another target, or none",
  resize: "a target is resized, moved, read less than a pixel off, or loses its box",
  reorder: "the children change, and with them the box of the target",
  finish: "the slide ends",
  finishStale: "a transition of a slide left behind ends",
  reveal: "the transition of the parent ends",
};

export function step(action: string): string {
  const told = steps[action.split("_")[0]];
  if (told === undefined) throw new Error(`${action} is no action of the FloatingIndicator model.`);
  return told;
}
