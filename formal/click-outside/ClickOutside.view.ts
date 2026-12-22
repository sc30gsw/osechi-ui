import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the click outside view";

export const title = "Presses of two pointers on a page with one click-outside region";

const starts: Readonly<Record<string, string>> = {
  none: "is up",
  inside: "pressed inside",
  outside: "pressed outside",
  left: "pressed an element that left the page",
};

const steps: Readonly<Record<string, string>> = {
  downInside: "goes down inside",
  downHidden: "goes down inside a closed shadow root",
  downOutside: "goes down outside",
  targetLeaves: "pressed an element that leaves the page",
  upInside: "goes up inside",
  upOutside: "goes up outside",
  upStopped: "goes up outside, on an element that stops the event",
  cancel: "is cancelled by the browser",
};

export function state(vars: { start: TlaValue; called: TlaValue }): string {
  const { start } = vars;
  if (typeof start !== "object" || start === null || Array.isArray(start)) {
    throw new Error(`${where} reads a start for each pointer.`);
  }
  const told = Object.entries(start).map(([pointer, value]) => {
    const start = starts[stringIn(value, where)];
    if (start === undefined) throw new Error(`${where} knows no such start.`);
    return `the ${pointer} pointer ${start}`;
  });
  return `${told.join(", ")}${vars.called === true ? ", the handler ran" : ""}`;
}

export function step(action: string): string {
  const [verb, pointer] = action.split("_");
  const told = steps[verb];
  if (told === undefined) throw new Error(`${action} is no action of the click outside model.`);
  return `the ${pointer} pointer ${told}`;
}
