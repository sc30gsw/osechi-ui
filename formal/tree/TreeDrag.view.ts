import { numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "The nodes src, index in it, and readme, dragged by the whole row";

type TreeDragVars = {
  dragged: TlaValue;
  target: TlaValue;
};

const where = "the TreeDrag view";

export function state({ dragged, target }: TreeDragVars) {
  if (numberIn(dragged, where) === 0) return "Nothing is dragged";
  return numberIn(target, where) === 0 ? "A node is dragged" : "A place is marked";
}

const steps: Readonly<Record<string, string>> = {
  grab: "you hold a handle",
  release: "you let the handle go",
  start: "you start to drag a node",
  over: "you drag over a node",
  overTheEnd: "you drag over a node",
  refused: "you drag over a place that allowDrop refuses",
  leave: "you leave a node",
  drop: "you drop",
  end: "the browser says the drag is over",
};

export function step(action: string): string {
  const told = steps[action.split("_")[0]];
  if (told === undefined) throw new Error(`${action} is no action of the TreeDrag model.`);
  return told;
}
