import { numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title =
  "The nodes src, index and theme in it, and docs, moved with the keyboard where every place is allowed";

type TreeMoveVars = {
  moved: TlaValue;
  target: TlaValue;
};

const where = "the TreeMove view";

export function state({ moved, target }: TreeMoveVars) {
  if (numberIn(moved, where) === 0) return "Nothing is picked up";
  return numberIn(target, where) === 0 ? "A node is picked up" : "A place is marked";
}

const steps: Readonly<Record<string, string>> = {
  pickUp: "you press Control and an arrow key",
  press: "you press an arrow key, Home or End",
  escape: "you press Escape",
  leave: "the focus goes to another element",
  enter: "you press Enter",
};

export function step(action: string): string {
  const told = steps[action.split("_")[0]];
  if (told === undefined) throw new Error(`${action} is no action of the TreeMove model.`);
  return told;
}
