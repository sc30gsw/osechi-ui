import type { DragState } from "#/src/types.ts";

type DragVector = readonly [x: number, y: number];

export type DragRules = {
  readonly axis: "x" | "y" | "lock" | undefined;
  readonly axisThreshold: number;
  readonly filterTaps: boolean;
  readonly tapThreshold: number;
  readonly threshold: number | DragVector;
};

export type DragGesture = {
  readonly pointer: number;
  readonly start: DragVector;
  readonly last: DragVector;
  readonly startedAt: number;
  readonly lastAt: number;
  readonly active: boolean;
  readonly locked: "x" | "y" | undefined;
  readonly velocity: DragVector;
};

export type DragSignal = {
  readonly type: "down" | "move" | "up" | "cancel";
  readonly pointer: number;
  readonly at: DragVector;
  readonly time: number;
};

type DragReport = Omit<DragState, "cancel" | "event">;

type DragStep = {
  readonly gesture: DragGesture | undefined;
  readonly report: DragReport | undefined;
};

type Constrained = { readonly locked: DragGesture["locked"]; readonly vector: DragVector };

const nowhere: DragVector = Object.freeze([0, 0] as const);
const velocityLastsFor = 100;

function each(vector: DragVector, change: (value: number) => number): DragVector {
  return [change(vector[0]), change(vector[1])];
}

function between(from: DragVector, to: DragVector): DragVector {
  return [to[0] - from[0], to[1] - from[1]];
}

function furthest(vector: DragVector): number {
  return Math.max(...each(vector, Math.abs));
}

function lockAfter(
  locked: DragGesture["locked"],
  vector: DragVector,
  rules: DragRules,
): DragGesture["locked"] {
  if (rules.axis !== "lock" || locked !== undefined) return locked;
  if (furthest(vector) <= rules.axisThreshold) return undefined;
  return Math.abs(vector[0]) >= Math.abs(vector[1]) ? "x" : "y";
}

function along(axis: "x" | "y" | undefined, vector: DragVector): DragVector {
  if (axis === "x") return [vector[0], 0];
  return axis === "y" ? [0, vector[1]] : vector;
}

function constrained(
  before: DragGesture["locked"],
  vector: DragVector,
  rules: DragRules,
): Constrained {
  const locked = lockAfter(before, vector, rules);
  return { locked, vector: along(rules.axis === "lock" ? locked : rules.axis, vector) };
}

function thresholdOf(rules: DragRules): DragVector {
  return typeof rules.threshold === "number" ? [rules.threshold, rules.threshold] : rules.threshold;
}

function staysUnder(vector: DragVector, allowed: DragVector): boolean {
  return Math.abs(vector[0]) < allowed[0] && Math.abs(vector[1]) < allowed[1];
}

function afterDown(signal: DragSignal, rules: DragRules): DragStep {
  const active = furthest(thresholdOf(rules)) === 0;
  return {
    gesture: {
      pointer: signal.pointer,
      start: signal.at,
      last: signal.at,
      startedAt: signal.time,
      lastAt: signal.time,
      active,
      locked: undefined,
      velocity: nowhere,
    },
    report: active
      ? {
          xy: signal.at,
          initial: signal.at,
          movement: nowhere,
          delta: nowhere,
          distance: nowhere,
          direction: nowhere,
          velocity: nowhere,
          elapsedTime: 0,
          first: true,
          last: false,
          active: true,
          tap: false,
          canceled: false,
        }
      : undefined,
  };
}

function velocityAfter(gesture: DragGesture, delta: DragVector, time: number): DragVector {
  if (time <= gesture.lastAt) return gesture.velocity;
  return each(delta, (change) => Math.abs(change) / (time - gesture.lastAt));
}

function movedOn(
  gesture: DragGesture,
  signal: DragSignal,
  next: Pick<DragGesture, "active" | "locked" | "velocity">,
): DragGesture {
  return {
    pointer: gesture.pointer,
    start: gesture.start,
    startedAt: gesture.startedAt,
    last: signal.at,
    lastAt: signal.time,
    active: next.active,
    locked: next.locked,
    velocity: next.velocity,
  };
}

function afterMove(gesture: DragGesture, signal: DragSignal, rules: DragRules): DragStep {
  const raw = between(gesture.start, signal.at);
  if (!gesture.active && staysUnder(raw, thresholdOf(rules))) {
    return { gesture: movedOn(gesture, signal, gesture), report: undefined };
  }
  const movement = constrained(gesture.locked, raw, rules);
  const delta = constrained(movement.locked, between(gesture.last, signal.at), rules);
  const velocity = velocityAfter(gesture, delta.vector, signal.time);
  return {
    gesture: movedOn(gesture, signal, { active: true, locked: delta.locked, velocity }),
    report: {
      xy: signal.at,
      initial: gesture.start,
      movement: movement.vector,
      delta: delta.vector,
      distance: each(movement.vector, Math.abs),
      direction: each(delta.vector, Math.sign),
      velocity,
      elapsedTime: signal.time - gesture.startedAt,
      first: !gesture.active,
      last: false,
      active: true,
      tap: false,
      canceled: false,
    },
  };
}

function reportOfUp(
  gesture: DragGesture,
  signal: DragSignal,
  rules: DragRules,
): DragReport | undefined {
  if (!gesture.active && !rules.filterTaps) return undefined;
  const movement = constrained(gesture.locked, between(gesture.start, signal.at), rules);
  const delta = gesture.active
    ? constrained(movement.locked, between(gesture.last, signal.at), rules)
    : movement;
  const rested = !gesture.active || signal.time - gesture.lastAt > velocityLastsFor;
  return {
    xy: signal.at,
    initial: gesture.start,
    movement: movement.vector,
    delta: delta.vector,
    distance: each(movement.vector, Math.abs),
    direction: each(delta.vector, Math.sign),
    velocity: rested ? nowhere : gesture.velocity,
    elapsedTime: signal.time - gesture.startedAt,
    first: !gesture.active,
    last: true,
    active: false,
    tap: rules.filterTaps && furthest(movement.vector) < rules.tapThreshold,
    canceled: false,
  };
}

function reportOfCancel(gesture: DragGesture, signal: DragSignal, rules: DragRules): DragReport {
  const movement = constrained(gesture.locked, between(gesture.start, gesture.last), rules).vector;
  return {
    xy: gesture.last,
    initial: gesture.start,
    movement,
    delta: nowhere,
    distance: each(movement, Math.abs),
    direction: nowhere,
    velocity: nowhere,
    elapsedTime: signal.time - gesture.startedAt,
    first: !gesture.active,
    last: true,
    active: false,
    tap: false,
    canceled: true,
  };
}

export function dragAfter(
  gesture: DragGesture | undefined,
  signal: DragSignal,
  rules: DragRules,
): DragStep {
  if (gesture === undefined) {
    if (signal.type === "down") return afterDown(signal, rules);
    return { gesture, report: undefined };
  }
  if (signal.type === "down" || signal.pointer !== gesture.pointer) {
    return { gesture, report: undefined };
  }
  if (signal.type === "move") return afterMove(gesture, signal, rules);
  const reportOf = signal.type === "up" ? reportOfUp : reportOfCancel;
  return { gesture: undefined, report: reportOf(gesture, signal, rules) };
}
