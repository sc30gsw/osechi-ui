import { booleanIn, numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the splitter drag view";
const nobody = 0;

export const title = "Two pointers over one handle of a splitter: whose drag it is";

type Vars = { holder: TlaValue; moved: TlaValue };

export function state({ holder, moved }: Vars): string {
  if (numberIn(holder, where) === nobody) return "No drag";
  return booleanIn(moved, where)
    ? "One pointer drags, and its move waits to be shown"
    : "One pointer drags, and the panes are where it left them";
}

const steps: Readonly<Record<string, string>> = {
  press: "it presses the handle, and a drag starts",
  move: "it moves",
  release: "it is released, and the panes go where it is",
  cancel: "the browser cancels it, and the panes keep its last move",
};

export function step(action: string, from: Vars): string {
  if (action === "frame") return "the page repaints, and the panes go to its last move";
  if (action === "letGo") return "the handle is turned off or its owner goes";
  const [kind, pointer] = action.split("_");
  const told = steps[kind];
  if (told === undefined) throw new Error(`${action} is no action of the splitter drag model.`);
  const holder = numberIn(from.holder, where);
  if (holder === Number(pointer)) {
    return kind === "press" ? "it presses again, and a new drag starts" : told;
  }
  return holder === nobody && kind === "press" ? told : "another pointer does something";
}
