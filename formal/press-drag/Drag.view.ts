import { recordIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the drag view";

export const title =
  "A gesture that createDrag follows, with a threshold, filterTaps and axis lock";

const steps: Readonly<Record<string, string>> = {
  press: "the primary button or a finger goes down",
  pressDisabled: "a press while enabled is false",
  otherPointer: "another pointer does something",
  move: "the pointer moves",
  up: "the pointer goes up",
  browserCancels: "the browser cancels the pointer",
  pageCancels: "your code calls cancel",
};

type Vars = { phase: TlaValue; locked: TlaValue; called: TlaValue };

export function state({ phase, locked }: Vars): string {
  const at = stringIn(phase, where);
  if (at === "up") return "No gesture";
  if (at === "held") return "Pressed, and not past the threshold";
  const axis = stringIn(locked, where);
  return axis === "none" ? "Dragging, with no axis yet" : `Dragging, locked to ${axis}`;
}

export function step(action: string, _: Vars, to: Vars): string {
  const told = steps[action.split("_")[0]];
  if (told === undefined) throw new Error(`${action} is no action of the drag model.`);
  const called = recordIn(to.called, where);
  if (called.told !== true) return `${told}, and the handler is not called`;
  const flags = ["first", "last", "tap", "canceled"].filter((flag) => called[flag] === true);
  return `${told}, and the handler is called${flags.length > 0 ? ` with ${flags.join(", ")}` : ""}`;
}
