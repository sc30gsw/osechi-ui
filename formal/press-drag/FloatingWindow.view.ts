import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the floating window view";

export const title = "A window that createFloatingWindow keeps inside the viewport";

const steps: Readonly<Record<string, string>> = {
  press: "the mouse goes down on its handle",
  pressDisabled: "the mouse goes down while enabled is false",
  pressExcluded: "the mouse goes down on an excluded part",
  pressOtherButton: "another mouse button goes down",
  move: "the pointer moves",
  arrowLeft: "the left arrow key is pressed",
  arrowRight: "the right arrow key is pressed",
  arrowUp: "the up arrow key is pressed",
  arrowDown: "the down arrow key is pressed",
  arrowDisabled: "an arrow key is pressed while enabled is false",
  release: "the pointer goes up",
  disable: "enabled turns false",
  replaceElement: "the element leaves and another takes its place",
  resizeViewport: "the viewport changes size",
  askLeft: "your code calls setPosition",
  askRight: "your code calls setPosition",
  askBottom: "your code calls setPosition",
  constrain: "the limit to the viewport turns on or off",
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
  return called === "none"
    ? `${told}, and nothing runs`
    : `${told}, and ${called.replace(" ", " then ")} runs`;
}
