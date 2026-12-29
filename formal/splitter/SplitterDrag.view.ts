import { booleanIn, numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the splitter drag view";
const nobody = 0;

export const title = "Whose drag it is, with two pointers over one handle of a splitter";

type Vars = { holder: TlaValue; resizing: TlaValue; waits: TlaValue; last: TlaValue };

export function state({ holder, resizing, waits }: Vars): string {
  if (numberIn(holder, where) === nobody) return "No drag";
  const pressed = booleanIn(resizing, where) ? "One pointer drags" : "One pointer holds the handle";
  return booleanIn(waits, where)
    ? `${pressed}, and its move waits to be shown`
    : `${pressed}, and the panes are where it left them`;
}

const steps: Readonly<Record<string, string>> = {
  press: "it presses the handle",
  move: "it moves",
  release: "it is released, and the panes go where it is if it moved",
  cancel: "the browser cancels it, and the panes stay where they are",
};

const stray = "another pointer does something";
const idlePress = "a pointer presses, and the drag goes on";

export function step(action: string, from: Vars, to: Vars): string {
  if (action === "frame") return "the page repaints, and the panes go to its last move";
  if (action === "letGo") return "the handle is turned off or its owner goes";
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the splitter drag model.`);
  const before = numberIn(from.holder, where);
  if (action === "press") {
    if (before === nobody) return told;
    const isAgain = to.resizing !== from.resizing || to.waits !== from.waits;
    return isAgain ? "it presses again, and the first drag ends" : idlePress;
  }
  const isStray = action === "move" ? to.last === from.last : before === numberIn(to.holder, where);
  return isStray ? stray : told;
}
