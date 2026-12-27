import {
  restOf,
  type SnapPoint,
  swipeEnd,
  swipeMoved,
  swipeStart,
} from "#/packages/core/src/drawer-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, numberIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "DrawerSwipe";
const unit = 100;
const size = 8 * unit;
const threshold = 0.25;
const pressedAt = 0;
const movedAt = 1000;
const points: Readonly<Record<string, SnapPoint>> = { half: 0.5, full: 1 };
const travels = { move_m4: -4, move_0: 0, move_1: 1, move_4: 4 } as const;
const speeds = { release_still: 0, release_closing: 2, release_opening: -2 } as const;

const nameOf = (point: SnapPoint | undefined) => (point === points.half ? "half" : "full");

export function drawerSwipeSuccessors(vars: Vars, end = swipeEnd): Successor[] {
  const snaps = booleanIn(vars.snaps, where);
  const refuses = booleanIn(vars.refuses, where);
  const opened = booleanIn(vars.opened, where);
  const snap = stringIn(vars.snap, where);
  const finger = stringIn(vars.finger, where);
  const offset = numberIn(vars.offset, where);
  const snapPoints = snaps ? [1, 0.5] : undefined;
  const restAt = (name: string) => {
    const point = points[name];
    if (point === undefined) throw new Error(`${where}: ${name} is no snap point.`);
    return restOf(point, size) / unit;
  };
  const rest = restAt(snap);
  const from = finger === "dragging" ? numberIn(vars.from, where) : rest;
  const first = snaps ? "half" : "full";
  const step = (label: string, changed: Vars): Successor => ({
    label,
    to: { ...vars, said: "nothing", ...changed },
  });
  if (!opened) return [step("open", { opened: true, snap: first, offset: restAt(first) })];
  const always = [
    step("appCloses", { opened: false, finger: "up", from: 0 }),
    ...Object.keys(points)
      .filter((name) => snaps && name !== snap)
      .map((name) =>
        step(`appMovesTo_${name}`, {
          snap: name,
          offset: finger === "dragging" ? offset : restAt(name),
        }),
      ),
  ];
  if (finger === "up") {
    return [
      ...always,
      step("press", { finger: "held" }),
      step("pressHandle", { finger: "dragging", from: rest }),
      step("pressOnAGestureOfItsOwn", {}),
    ];
  }
  const moves = Object.entries(travels).map(([label, travel]) => {
    const toward = travel * unit;
    if (finger !== "dragging" && swipeStart(toward, 0, rest > 0) !== "starts")
      return step(label, {});
    const pressed = { offset: from * unit, at: pressedAt, speed: 0 };
    const moved = swipeMoved(pressed, from * unit, toward, movedAt);
    return step(label, { finger: "dragging", from, offset: moved.offset / unit });
  });
  const canFlick = ([, speed]: [string, number]) => speed <= 0 || finger === "held" || offset > 0;
  const releases = Object.entries(speeds)
    .filter(canFlick)
    .map(([label, speed]) => {
      if (finger === "held") return step(label, { finger: "up" });
      const last = { offset: offset * unit, at: movedAt, speed };
      const ended = end(last, movedAt, { size, threshold, snapPoints });
      if (ended.closes) {
        return step(label, {
          finger: "up",
          from: 0,
          opened: refuses,
          offset: refuses ? rest : offset,
          said: "close",
        });
      }
      const next = nameOf(ended.snapPoint);
      return step(label, {
        finger: "up",
        from: 0,
        snap: next,
        offset: ended.rest / unit,
        said: next === snap ? "nothing" : next,
      });
    });
  const givenUp = { finger: "up", from: 0, offset: rest };
  return [
    ...always,
    ...moves,
    ...(finger === "held" && swipeStart(0, unit, rest > 0) === "gives-up"
      ? [step("moveAcross", { finger: "up" })]
      : []),
    ...releases,
    step("browserTakesThePointer", givenUp),
    step("swipeIsTurnedOff", givenUp),
  ];
}
