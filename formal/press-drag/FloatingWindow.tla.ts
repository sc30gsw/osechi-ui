import { TLA } from "tla";
import {
  askedByKey,
  type FloatingWindowRoom,
  keptInRoom,
  movedTo,
  positionAsked,
} from "#/packages/primitives/src/internal-floating-window-decisions.ts";

const offset = 1;
const firstPlace = 2;
const pixels = 10;

let constrained!: boolean;
let axis!: "free" | "x";
let viewport: 5 | 7 = 5;
let size: 1 | 5 = 1;
let x = firstPlace;
let y = firstPlace;
let dragging = false;
let called:
  | "none"
  | "onDragStart"
  | "onPositionChange"
  | "onDragEnd"
  | "onPositionChange onDragEnd" = "onPositionChange";

const roomNow = (): FloatingWindowRoom => ({
  viewport: { width: viewport, height: viewport },
  size: { width: size, height: size },
  constrained,
  offset,
});

const kept = (value: number) =>
  constrained ? Math.max(offset, Math.min(value, viewport - size - offset)) : value;

const place = (next: { x: number; y: number }, left: number, top: number) => {
  if (next.x !== kept(left) || next.y !== kept(top)) {
    throw new Error("itGoesWhereItIsAskedAndStaysInItsRoom");
  }
  x = next.x;
  y = next.y;
  called = "onPositionChange";
};

const go = (left: number, top: number) =>
  place(
    movedTo({ x, y }, { x: left, y: top }, axis === "x" ? "x" : undefined, roomNow()),
    left,
    axis === "x" ? y : top,
  );

const ignore = () => {
  called = "none";
};

const ignoreAtRest = () => {
  if (dragging) return;
  ignore();
};

export const press = () => {
  called = dragging ? "none" : "onDragStart";
  dragging = true;
};

export const pressDisabled = () => ignoreAtRest();

export const pressExcluded = () => ignoreAtRest();

export const pressOtherButton = () => ignoreAtRest();

export const arrowDisabled = () => ignoreAtRest();

export const move = (left: 0 | 2 | 4, top: 0 | 4) => {
  const from = { x, y };
  if (dragging) go(left, top);
  else ignore();
  if (!dragging && (x !== from.x || y !== from.y)) {
    throw new Error("aPointerMovesItOnlyInADrag");
  }
};

const endDrag = () => {
  called = dragging ? "onDragEnd" : "none";
  dragging = false;
};

export const release = () => endDrag();

export const disable = () => endDrag();

export const replaceElement = () => {
  const ends = dragging;
  place(keptInRoom({ x: firstPlace, y: firstPlace }, roomNow()), firstPlace, firstPlace);
  dragging = false;
  if (ends) called = "onPositionChange onDragEnd";
};

const arrow = (key: string, across: number, down: number) => {
  const event = { key, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false };
  const asked = askedByKey({ x: x * pixels, y: y * pixels }, event);
  if (asked === undefined) throw new Error("anArrowKeyAsksForAPlace");
  if (asked.x !== (x + across) * pixels || asked.y !== (y + down) * pixels) {
    throw new Error("anArrowKeyAsksForOneStep");
  }
  const left = asked.x / pixels;
  const top = asked.y / pixels;
  if (left < 0 || left > 5 || top < 0 || top > 5) return;
  go(left, top);
};

export const arrowLeft = () => arrow("ArrowLeft", -1, 0);

export const arrowRight = () => arrow("ArrowRight", 1, 0);

export const arrowUp = () => arrow("ArrowUp", 0, -1);

export const arrowDown = () => arrow("ArrowDown", 0, 1);

export const askLeft = () => place(positionAsked({ left: 0 }, { x, y }, roomNow()), 0, y);

export const askRight = () =>
  place(positionAsked({ right: 0 }, { x, y }, roomNow()), viewport - size, y);

export const askBottom = () =>
  place(positionAsked({ bottom: 0 }, { x, y }, roomNow()), x, viewport - size);

const stayInside = () => {
  const left = x;
  const top = y;
  place(keptInRoom({ x, y }, roomNow()), x, y);
  if (x === left && y === top) called = "none";
};

export const resize = () => {
  size = size === 1 ? 5 : 1;
  stayInside();
};

export const resizeViewport = () => {
  viewport = viewport === 5 ? 7 : 5;
  stayInside();
};

export const constrain = () => {
  constrained = !constrained;
  stayInside();
};

const isInside = (value: number) =>
  value >= offset && value <= Math.max(offset, viewport - size - offset);

export const aConstrainedWindowIsInsideOrShowsItsNearEdge = () =>
  !constrained || (isInside(x) && isInside(y));

type Before = {
  constrained: boolean;
  viewport: number;
  size: number;
  x: number;
  y: number;
  dragging: boolean;
};

const isStill = (before: Before) => before.x === x && before.y === y;

export const everyMoveOfItIsTold = TLA.always(
  (before: Before) =>
    isStill(before) || called === "onPositionChange" || called === "onPositionChange onDragEnd",
);

export const aChangeOfItsRoomIsToldOnlyWhenItMoves = TLA.always(
  (before: Before) =>
    (before.size === size && before.viewport === viewport && before.constrained === constrained) ||
    (called === "none") === isStill(before),
);

export const aDragStartsOnce = TLA.always(
  (before: Before) => (called === "onDragStart") === (!before.dragging && dragging),
);

export const aDragEndsOnce = TLA.always(
  (before: Before) =>
    (called === "onDragEnd" || called === "onPositionChange onDragEnd") ===
    (before.dragging && !dragging),
);
