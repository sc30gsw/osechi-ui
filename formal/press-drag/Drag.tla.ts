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

type Report = NonNullable<ReturnType<typeof dragAfter>["report"]>;

const judgePlaces = (type: DragSignal["type"], x: number, y: number, report: Report) => {
  const { xy, initial, movement, distance, elapsedTime } = report;
  const isDown = type === "down";
  if (!isAt(xy, x, y)) throw new Error("aReportGivesThePointerOrTheLastPlace");
  if (!isAt(initial, isDown ? x : 0, isDown ? y : 0)) throw new Error("aReportKeepsItsStart");
  if (!isAt(distance, Math.abs(movement[0]), Math.abs(movement[1]))) {
    throw new Error("theDistanceIsTheLengthOfTheMovement");
  }
  if (elapsedTime !== (isDown ? 0 : 1)) throw new Error("theTimeCountsFromThePress");
  const along = axis === "x" ? "x" : lockFrom(locked, x, y);
  if (!isAt(movement, along === "y" ? 0 : x, along === "x" ? 0 : y)) {
    throw new Error("theMovementFollowsItsAxis");
  }
};

const isShort = (vector: Point) =>
  Math.abs(vector[0]) < tapThreshold && Math.abs(vector[1]) < tapThreshold;

const judgeMoment = (type: DragSignal["type"], report: Report) => {
  const ends = type === "up" || type === "cancel";
  if (report.first !== (phase !== "dragging")) throw new Error("onlyTheFirstReportIsFirst");
  if (report.last !== ends || report.active !== !ends) {
    throw new Error("onlyTheReportOfAnEndIsLast");
  }
  if (report.canceled !== (type === "cancel")) throw new Error("onlyACancelIsCanceled");
  if (report.tap !== (type === "up" && filterTaps && isShort(report.movement))) {
    throw new Error("onlyAShortPressIsATap");
  }
};

const judgeLock = (type: DragSignal["type"], x: number, y: number, next: Lock) => {
  const lock = lockFrom(locked, x, y);
  if (next !== (type === "move" ? lockFrom(lock, x - at[0], y - at[1]) : lock)) {
    throw new Error("aDragLocksToTheAxisItMovesAlong");
  }
};

const tell = (report: Report) => {
  called = {
    told: true,
    first: report.first,
    last: report.last,
    active: report.active,
    tap: report.tap,
    canceled: report.canceled,
    movement: [report.movement[0], report.movement[1]],
  };
};

const letGo = () => {
  phase = "up";
  at = [0, 0];
  locked = "none";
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
  const across = type === "cancel" ? at[0] : x;
  const down = type === "cancel" ? at[1] : y;
  if (report === undefined) nothing();
  else {
    judgePlaces(type, across, down, report);
    judgeMoment(type, report);
    if (gesture !== undefined) judgeLock(type, across, down, gesture.locked ?? "none");
    tell(report);
  }
  if (gesture === undefined) {
    if (type === "down") throw new Error("aPressBeginsAGesture");
    letGo();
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
  letGo();
};

export const onlyAThresholdHoldsAPress = () => phase !== "held" || threshold === 2;

export const aDragStaysOnItsAxis = () =>
  (axis !== "x" || called.movement[1] === 0) &&
  (locked === "none" || called.movement[0] === 0 || called.movement[1] === 0);

export const aTapIsShort = () => !called.tap || (filterTaps && isShort(called.movement));

type Before = { phase: Phase; locked: Lock };

/** @always */
export const firstIsToldOnce = (before: Before) => !called.first || before.phase !== "dragging";

export const aPressUnderTheThresholdMovesNothing = () => phase !== "held" || !called.told;

export const aReportIsActiveUntilTheLast = () => !called.told || called.active !== called.last;

/** @always */
export const aLockNeverChanges = (before: Before) =>
  before.locked === "none" || phase === "up" || before.locked === locked;
