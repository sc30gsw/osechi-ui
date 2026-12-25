import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the scroller view";

export const title = "What createScroller does with a mouse that presses, drags and clicks";

const steps: Readonly<Record<string, string>> = {
  press: "a button goes down",
  moveNear: "the mouse moves by five pixels or less",
  moveFar: "the mouse moves by more than five pixels",
  release: "the button goes up",
  leave: "the pointer goes off the element",
  noClickFollows: "no click follows the release",
  clickInside: "a click arrives",
  switchDraggable: "draggable is switched",
};

const clicks: Readonly<Record<string, string>> = {
  none: "",
  reaches: ", and it reaches what it is on",
  swallowed: ", and it is swallowed",
};

type Vars = {
  draggable: TlaValue;
  dragging: TlaValue;
  moved: TlaValue;
  swallowing: TlaValue;
  click: TlaValue;
};

function dragOf(dragging: TlaValue, moved: TlaValue): string {
  if (dragging === true) return moved === true ? "Dragging, past five pixels" : "Dragging";
  return moved === true ? "The pointer left a drag past five pixels" : "Not dragging";
}

export function state({ draggable, dragging, moved, swallowing }: Vars): string[] {
  return [
    `${dragOf(dragging, moved)}${draggable === true ? "" : ", not draggable"}`,
    swallowing === true ? "The next click is swallowed" : "The next click goes through",
  ];
}

export function step(action: string, _from: Vars, to: Vars): string {
  const told = steps[action];
  const click = clicks[stringIn(to.click, where)];
  if (told === undefined || click === undefined) {
    throw new Error(`${action} is no action of the scroller model.`);
  }
  return `${told}${click}`;
}
