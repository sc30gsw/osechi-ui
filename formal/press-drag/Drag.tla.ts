import {
  dragAfter,
  type DragGesture,
  type DragSignal,
} from "#/packages/primitives/src/internal-drag-decisions.ts";

type Across = -1 | 0 | 1 | 3;
type Down = 0 | 3;
type Phase = "up" | "held" | "dragging";
type Lock = "none" | "x" | "y";
type Point = readonly [x: number, y: number];

const tapThreshold = 2;
const axisThreshold = 1;

let axis!: "free" | "x" | "lock";
let threshold!: 0 | 2;
let filterTaps!: boolean;
let phase: Phase = "up";
let at: Point = [0, 0];
let locked: Lock = "none";
let called = {
  told: false,
  first: false,
  last: false,
  active: false,
  tap: false,
  canceled: false,
  movement: [0, 0] as Point,
};

const nothing = () => {
  called = {
    told: false,
    first: false,
    last: false,
    active: false,
    tap: false,
    canceled: false,
    movement: [0, 0],
  };
};

const gestureNow = (): DragGesture | undefined =>
  phase === "up"
    ? undefined
    : {
        pointer: 1,
        start: [0, 0],
        last: [at[0], at[1]],
        startedAt: 0,
        lastAt: 0,
        active: phase === "dragging",
        locked: locked === "none" ? undefined : locked,
        velocity: [0, 0],
      };

const isAt = (vector: Point, x: number, y: number) => vector[0] === x && vector[1] === y;

const lockFrom = (lock: Lock, x: number, y: number): Lock => {
  if (axis !== "lock" || lock !== "none") return lock;
  if (Math.abs(x) <= axisThreshold && Math.abs(y) <= axisThreshold) return "none";
  return Math.abs(x) >= Math.abs(y) ? "x" : "y";
};

const take = (type: DragSignal["type"], x: number, y: number, pointer: number) => {
  const { gesture, report } = dragAfter(
    gestureNow(),
    { type, pointer, at: [x, y], time: 1 },
    {
      axis: axis === "free" ? undefined : axis,
      axisThreshold,
      filterTaps,
      tapThreshold,
      threshold,
    },
  );
  if (report === undefined) nothing();
  else {
    const { xy, initial, movement, distance, elapsedTime } = report;
    const isDown = type === "down";
    const isCancel = type === "cancel";
    if (!isAt(xy, isCancel ? at[0] : x, isCancel ? at[1] : y)) {
      throw new Error("aReportGivesThePointerOrTheLastPlace");
    }
    if (!isAt(initial, isDown ? x : 0, isDown ? y : 0)) throw new Error("aReportKeepsItsStart");
    if (!isAt(distance, Math.abs(movement[0]), Math.abs(movement[1]))) {
      throw new Error("theDistanceIsTheLengthOfTheMovement");
    }
    if (elapsedTime !== (isDown ? 0 : 1)) throw new Error("theTimeCountsFromThePress");
    const across = isCancel ? at[0] : x;
    const down = isCancel ? at[1] : y;
    const lock = lockFrom(locked, across, down);
    const along = axis === "x" ? "x" : lock;
    if (!isAt(movement, along === "y" ? 0 : across, along === "x" ? 0 : down)) {
      throw new Error("theMovementFollowsItsAxis");
    }
    const ends = type === "up" || isCancel;
    if (report.first !== (phase !== "dragging")) throw new Error("onlyTheFirstReportIsFirst");
    if (report.last !== ends || report.active !== !ends) {
      throw new Error("onlyTheReportOfAnEndIsLast");
    }
    if (report.canceled !== isCancel) throw new Error("onlyACancelIsCanceled");
    const isShort = Math.abs(movement[0]) < tapThreshold && Math.abs(movement[1]) < tapThreshold;
    if (report.tap !== (type === "up" && filterTaps && isShort)) {
      throw new Error("onlyAShortPressIsATap");
    }
    const next = type === "move" ? lockFrom(lock, x - at[0], y - at[1]) : lock;
    if (gesture !== undefined && (gesture.locked ?? "none") !== next) {
      throw new Error("aDragLocksToTheAxisItMovesAlong");
    }
    called = {
      told: true,
      first: report.first,
      last: report.last,
      active: report.active,
      tap: report.tap,
      canceled: report.canceled,
      movement: [movement[0], movement[1]],
    };
  }
  if (gesture === undefined) {
    if (type === "down") throw new Error("aPressBeginsAGesture");
    phase = "up";
    at = [0, 0];
    locked = "none";
    return;
  }
  phase = gesture.active ? "dragging" : "held";
  at = [gesture.last[0], gesture.last[1]];
  locked = gesture.locked ?? "none";
};

export const press = () => {
  if (phase !== "up") return;
  take("down", 0, 0, 1);
  if (called.told !== (threshold === 0)) throw new Error("aPressIsToldOnlyWithNoThreshold");
};

export const pressDisabled = () => {
  if (phase !== "up") return;
  nothing();
};

export const otherPointer = (type: DragSignal["type"]) => {
  if (phase === "up") return;
  const before = phase;
  take(type, 3, 3, 2);
  if (called.told || phase !== before) throw new Error("anotherPointerChangesNothing");
};

export const move = (x: Across, y: Down) => {
  if (phase === "up") return;
  const passes = phase === "dragging" || Math.abs(x) >= threshold || y >= threshold;
  take("move", x, y, 1);
  if (called.told !== passes || !isAt(at, x, y)) {
    throw new Error("aMoveIsToldOnceItPassesTheThreshold");
  }
};

export const up = (x: Across, y: Down) => {
  if (phase === "up") return;
  const isTold = phase === "dragging" || filterTaps;
  take("up", x, y, 1);
  if (called.told !== isTold || called.last !== isTold) {
    throw new Error("aDragOrATapIsToldItsEnd");
  }
};

export const browserCancels = () => {
  if (phase === "up") return;
  take("cancel", 0, 0, 1);
  if (!called.told || !called.last || !called.canceled) throw new Error("aCancelIsTold");
};

export const pageCancels = () => {
  if (phase === "up") return;
  nothing();
  phase = "up";
  at = [0, 0];
  locked = "none";
};

export const onlyAThresholdHoldsAPress = () => phase !== "held" || threshold === 2;

export const aDragStaysOnItsAxis = () =>
  (axis !== "x" || called.movement[1] === 0) &&
  (locked === "none" || called.movement[0] === 0 || called.movement[1] === 0);

export const aTapIsShort = () =>
  !called.tap ||
  (filterTaps &&
    Math.abs(called.movement[0]) < tapThreshold &&
    Math.abs(called.movement[1]) < tapThreshold);

type Before = { phase: Phase; locked: Lock };

/** @always */
export const firstIsToldOnce = (before: Before) => !called.first || before.phase !== "dragging";

export const aPressUnderTheThresholdMovesNothing = () => phase !== "held" || !called.told;

export const aReportIsActiveUntilTheLast = () => !called.told || called.active !== called.last;

/** @always */
export const aLockNeverChanges = (before: Before) =>
  before.locked === "none" || phase === "up" || before.locked === locked;
