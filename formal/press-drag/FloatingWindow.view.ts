import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the floating window view";

export const title = "A window that createFloatingWindow keeps inside the viewport";

const steps: Readonly<Record<string, string>> = {
  press: "a press on its handle",
  pressDisabled: "a press while enabled is false",
  pressExcluded: "a press on an excluded part",
  pressOtherButton: "a press of another mouse button",
  move: "the pointer moves",
  release: "the pointer goes up",
  askLeft: "your code calls setPosition",
  askRight: "your code calls setPosition",
  askBottom: "your code calls setPosition",
  constrain: "constrainToViewport changes",
  resize: "the window changes size",
};

type Vars = { dragging: TlaValue; called: TlaValue };

export function state({ dragging }: Vars): string {
  return dragging === true ? "It follows the pointer" : "It rests";
}

export function step(action: string, _: Vars, to: Vars): string {
  const told = steps[action.split("_")[0]];
  if (told === undefined) throw new Error(`${action} is no action of the floating window model.`);
  const called = stringIn(to.called, where);
  return called === "none" ? `${told}, and nothing runs` : `${told}, and ${called} runs`;
}
