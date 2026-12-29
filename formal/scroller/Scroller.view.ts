import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the scroller view";

export const title = "What createScroller does with a mouse that presses, drags and clicks";

const steps: Readonly<Record<string, string>> = {
  press: "the primary button goes down",
  pressOther: "another button goes down",
  pressKey: "a key goes down",
  moveNear: "the mouse moves by five pixels or less",
  moveFar: "the mouse moves by more than five pixels",
  leave: "the pointer goes off the element",
  release: "the primary button goes up, anywhere",
  releaseOther: "another button goes up",
  moveWithNoButton: "the mouse moves with the button already up",
  browserDrags: "the browser starts its own drag of what was pressed",
  windowLosesFocus: "the window loses focus",
  releaseTaskEnds: "the task of the release ends",
  clickArrives: "a click arrives, anywhere",
  switchDraggable: "draggable is switched",
};

const clicks: Readonly<Record<string, string>> = {
  none: "",
  reaches: ", and it reaches what it is on",
  swallowed: ", and it is swallowed",
};

const drags: Readonly<Record<string, string>> = {
  none: "Not dragging",
  near: "Dragging",
  far: "Dragging, past five pixels",
};

type Vars = {
  draggable: TlaValue;
  drag: TlaValue;
  swallowing: TlaValue;
  click: TlaValue;
};

export function state({ drag, swallowing }: Vars): string[] {
  const dragging = drags[stringIn(drag, where)];
  if (dragging === undefined) throw new Error("the scroller model holds a drag the view lacks.");
  return [dragging, swallowing === true ? "A click is swallowed" : "A click goes through"];
}

export function step(action: string, from: Vars, to: Vars): string {
  const told = steps[action];
  const click = clicks[stringIn(to.click, where)];
  if (told === undefined || click === undefined) {
    throw new Error(`${action} is no action of the scroller model.`);
  }
  const off = action === "press" && from.draggable !== true ? " while it is not draggable" : "";
  return `${told}${off}${click}`;
}
