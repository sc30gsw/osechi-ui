import { TLA } from "tla";
import {
  type Drag,
  dragAfter,
  type DragSignal,
} from "#/packages/primitives/src/internal-scroller-decisions.ts";

let draggable!: boolean;
let drag: Drag = "none";
let swallowing = false;
let click: "none" | "reaches" | "swallowed" = "none";

const take = (signal: DragSignal) => {
  const next = dragAfter({ drag, swallowing }, signal);
  if (typeof next.swallowing !== "boolean") throw new Error("theSwallowIsOnOrOff");
  drag = next.drag;
  swallowing = next.swallowing;
  click = "none";
};

const expire = () => {
  const before = drag;
  take("expired");
  if (swallowing) throw new Error("aPressOrTheTaskOfTheReleaseEndsTheSwallow");
  if (drag !== before) throw new Error("anEndedSwallowLeavesTheDrag");
};

const isIdle = () => drag === "none";

const drop = () => {
  if (isIdle()) return;
  const before = swallowing;
  take("dropped");
  if (!isIdle()) throw new Error("aDropEndsTheDrag");
  if (swallowing !== before) throw new Error("aDropLeavesTheSwallow");
};

const stay = () => {
  click = "none";
};

export const press = () => {
  expire();
  if (!draggable) return;
  take("pressed");
  if (drag !== "near" || swallowing) throw new Error("aPressStartsADragAndSwallowsNothing");
};

export const pressOther = () => expire();

export const pressKey = () => expire();

export const moveNear = () => stay();

export const moveFar = () => {
  const before = { drag, swallowing };
  take("movedFar");
  if (drag !== (before.drag === "none" ? "none" : "far")) {
    throw new Error("aFarMoveCountsInADragAlone");
  }
  if (swallowing !== before.swallowing) throw new Error("aMoveLeavesTheSwallow");
};

export const leave = () => stay();

export const release = () => {
  const armed = swallowing || drag === "far";
  take("released");
  if (drag !== "none") throw new Error("aReleaseEndsTheDrag");
  if (swallowing !== armed) throw new Error("onlyTheReleaseOfAFarDragArmsTheSwallow");
};

export const releaseOther = () => stay();

export const moveWithNoButton = () => drop();

export const browserDrags = () => drop();

export const windowLosesFocus = () => drop();

export const releaseTaskEnds = () => {
  if (!swallowing) return;
  expire();
};

export const clickArrives = () => {
  click = swallowing ? "swallowed" : "reaches";
};

export const switchDraggable = () => {
  draggable = !draggable;
  click = "none";
};

type Before = { draggable: boolean; drag: Drag; swallowing: boolean };

export const aDragStartsAtAPressWhileDraggable = TLA.always(
  (before: Before) =>
    before.drag !== "none" || drag === "none" || (before.draggable && drag === "near"),
);

export const onlyAnArmedSwallowTakesAClick = TLA.always(
  (before: Before) => click !== "swallowed" || before.swallowing,
);
