import {
  dragAfter,
  type DragGesture,
  type DragRules,
  type DragSignal,
} from "#/packages/primitives/src/internal-drag-decisions.ts";
import {
  askedByKey,
  type FloatingWindowRoom,
  keptInRoom,
  movedTo,
  positionAsked,
} from "#/packages/primitives/src/internal-floating-window-decisions.ts";
import {
  type Hold,
  holdAfter,
  notHeld,
  type HoldCall,
  type HoldSignal,
} from "#/packages/primitives/src/internal-hold-repeat-decisions.ts";
import {
  type LongPress,
  longPressAfter,
  type LongPressInput,
  type LongPressSignal,
  movedTooFar,
} from "#/packages/primitives/src/internal-long-press-decisions.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import {
  booleanIn,
  numberIn,
  numbersIn,
  recordIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

const inputs = ["mouse", "touch"] as const;

function inputIn(value: TlaValue, where: string): LongPressInput {
  const input = inputs.find((known) => known === stringIn(value, where));
  if (input === undefined) throw new Error(`${where}: the model holds no such input.`);
  return input;
}

function longPressIn(vars: Vars, where: string): LongPress {
  const phase = stringIn(vars.phase, where);
  if (phase === "idle") return { phase };
  if (phase !== "pressed" && phase !== "long") throw new Error(`${where}: ${phase} is no phase.`);
  return { phase, input: inputIn(vars.input, where) };
}

export function longPressSuccessors(vars: Vars, after = longPressAfter): Successor[] {
  const where = "LongPress";
  const listed = recordIn(vars.listed, where);
  const press = longPressIn(vars, where);
  const events = inputs.filter((input) => booleanIn(listed[input], where));
  const cancelOnMove = booleanIn(vars.cancelsOnMove, where);
  const unchanged = { ...vars, called: "none" };
  const step = (label: string, signal: LongPressSignal): Successor => {
    const { press: next, call } = after(press, signal, events);
    const input = next.phase === "idle" ? "none" : next.input;
    return { label, to: { ...vars, phase: next.phase, input, called: call } };
  };
  const moved = (label: string, input: LongPressInput, x: number): Successor =>
    movedTooFar({ x: 0, y: 0 }, { x, y: 0 }, cancelOnMove)
      ? step(label, { type: "tooFar", input })
      : { label, to: unchanged };
  return [
    ...inputs.flatMap((input) => [
      step(`start_${input}`, { type: "start", input }),
      step(`end_${input}`, { type: "end", input }),
      moved(`moveFar_${input}`, input, 11),
      moved(`moveNear_${input}`, input, 10),
      {
        label: `list_${input}`,
        to: {
          ...unchanged,
          listed: { ...listed, [input]: !booleanIn(listed[input], where) },
        },
      },
    ]),
    ...(press.phase === "pressed" ? [step("held", { type: "held" })] : []),
  ];
}

const mostRunsCounted = 3;

export function holdRepeatSuccessors(vars: Vars, after = holdAfter): Successor[] {
  const where = "HoldRepeat";
  const repeats = booleanIn(vars.repeats, where);
  const waiting = stringIn(vars.waiting, where);
  const step = (
    label: string,
    signal: "start" | "due" | "stop",
    inside: { readonly onStart?: "stop"; readonly onTrigger?: "start" | "stop" } = {},
  ): Successor => {
    const now: { hold: Hold; waits: string; inside: typeof inside } = {
      hold: booleanIn(vars.held, where)
        ? { held: true, count: numberIn(vars.count, where) }
        : notHeld,
      waits: waiting,
      inside,
    };
    const called: HoldCall[] = [];
    const take = (taken: HoldSignal) => {
      const { hold, calls, waits } = after(now.hold, taken);
      Object.assign(now, { hold, waits });
      for (const call of calls) {
        called.push(call);
        const asked = call === "onStop" ? undefined : now.inside[call];
        if (asked) {
          now.inside = {};
          take({ kind: asked });
        }
        if (now.hold !== hold) break;
        if (call === "onTrigger") take({ kind: "triggered", repeats });
      }
    };
    take({ kind: signal });
    return {
      label,
      to: {
        ...vars,
        held: now.hold.held,
        count: Math.min(now.hold.count, mostRunsCounted),
        waiting: now.waits,
        called,
      },
    };
  };
  return [
    step("start", "start"),
    step("start_ending", "start", { onTrigger: "stop" }),
    step("start_refused", "start", { onStart: "stop" }),
    ...(waiting === "none"
      ? []
      : [
          step("due", "due"),
          step("due_ending", "due", { onTrigger: "stop" }),
          step("due_restarting", "due", { onTrigger: "start" }),
        ]),
    step("stop", "stop"),
    { label: "option", to: { ...vars, repeats: !repeats, called: [] } },
  ];
}

const dragPoints = [-1, 0, 1, 3].flatMap((x) => [0, 3].map((y): [number, number] => [x, y]));
const pointName = ([x, y]: readonly [number, number]) => `${x < 0 ? `m${-x}` : x}_${y}`;

function vectorIn(value: TlaValue, where: string): [number, number] {
  const [x, y] = numbersIn(value, where);
  return [x, y];
}

function gestureIn(vars: Vars, where: string): DragGesture | undefined {
  const phase = stringIn(vars.phase, where);
  if (phase === "up") return undefined;
  const locked = stringIn(vars.locked, where);
  return {
    pointer: 1,
    start: [0, 0],
    last: vectorIn(vars.at, where),
    startedAt: 0,
    lastAt: 0,
    active: phase === "dragging",
    locked: locked === "x" || locked === "y" ? locked : undefined,
    velocity: [0, 0],
  };
}

function dragRulesIn(vars: Vars, where: string): DragRules {
  const axis = stringIn(vars.axis, where);
  return {
    axis: axis === "x" || axis === "lock" ? axis : undefined,
    axisThreshold: 1,
    filterTaps: booleanIn(vars.filterTaps, where),
    tapThreshold: 2,
    threshold: numberIn(vars.threshold, where),
  };
}

export function dragSuccessors(vars: Vars, after = dragAfter): Successor[] {
  const where = "Drag";
  const gesture = gestureIn(vars, where);
  const rules = dragRulesIn(vars, where);
  const nothing: Vars = {
    told: false,
    first: false,
    last: false,
    active: false,
    tap: false,
    canceled: false,
    movement: [0, 0],
  };
  const held = (next: DragGesture | undefined): Vars => ({
    phase: next === undefined ? "up" : next.active ? "dragging" : "held",
    at: next === undefined ? [0, 0] : [...next.last],
    locked: next?.locked ?? "none",
  });
  const step = (
    label: string,
    type: DragSignal["type"],
    at: readonly [number, number] = [0, 0],
    pointer = 1,
  ): Successor => {
    const { gesture: next, report } = after(gesture, { type, pointer, at, time: 1 }, rules);
    const called: Vars =
      report === undefined
        ? nothing
        : {
            told: true,
            first: report.first,
            last: report.last,
            active: report.active,
            tap: report.tap,
            canceled: report.canceled,
            movement: [...report.movement],
          };
    return { label, to: { ...vars, ...held(next), called } };
  };
  if (gesture === undefined) {
    return [step("press", "down"), { label: "pressDisabled", to: { ...vars, called: nothing } }];
  }
  return [
    ...(["down", "move", "up", "cancel"] as const).map((type) =>
      step("otherPointer", type, [3, 3], 2),
    ),
    ...dragPoints.flatMap((point) => [
      step(`move_${pointName(point)}`, "move", point),
      step(`up_${pointName(point)}`, "up", point),
    ]),
    step("browserCancels", "cancel"),
    { label: "pageCancels", to: { ...vars, ...held(undefined), called: nothing } },
  ];
}

const windowMoves = [0, 2, 4].flatMap((x) => [0, 4].map((y) => ({ x, y })));
const firstPlace = { x: 2, y: 2 };
const arrowKeys = ["Left", "Right", "Up", "Down"];
const pixelsPerStep = 10;
const inPixels = ({ x, y }: { x: number; y: number }) => ({
  x: x * pixelsPerStep,
  y: y * pixelsPerStep,
});
const reaches = (at: number) => at >= 0 && at <= 5;

export function floatingWindowSuccessors(vars: Vars, keep = keptInRoom): Successor[] {
  const where = "FloatingWindow";
  const size = numberIn(vars.size, where);
  const viewport = numberIn(vars.viewport, where);
  const dragging = booleanIn(vars.dragging, where);
  const position = { x: numberIn(vars.x, where), y: numberIn(vars.y, where) };
  const constrained = booleanIn(vars.constrained, where);
  const roomFor = (side: number, bound = constrained, view = viewport) => ({
    viewport: { width: view, height: view },
    size: { width: side, height: side },
    constrained: bound,
    offset: 1,
  });
  const axis = vars.axis === "x" ? "x" : undefined;
  const to = (changed: Vars): Vars => ({ ...vars, called: "none", ...changed });
  const asked = (edges: Parameters<typeof positionAsked>[0]) =>
    to({ ...positionAsked(edges, position, roomFor(size)), called: "onPositionChange" });
  const otherSize = size === 1 ? 5 : 1;
  const otherViewport = viewport === 5 ? 7 : 5;
  const ended: Vars = dragging ? { dragging: false, called: "onDragEnd" } : {};
  const kept = (label: string, changed: Vars, room: FloatingWindowRoom): Successor => {
    const next = keep(position, room);
    const moved = next.x !== position.x || next.y !== position.y;
    return {
      label,
      to: to({ ...changed, ...next, called: moved ? "onPositionChange" : "none" }),
    };
  };
  const arrow = (direction: string): Successor[] => {
    const pixels = askedByKey(inPixels(position), {
      key: `Arrow${direction}`,
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
    });
    if (pixels === undefined) throw new Error(`${where}: no arrow key points ${direction}.`);
    const asked = { x: pixels.x / pixelsPerStep, y: pixels.y / pixelsPerStep };
    if (!reaches(asked.x) || !reaches(asked.y)) return [];
    const next = movedTo(position, asked, axis, roomFor(size));
    return [{ label: `arrow${direction}`, to: to({ ...next, called: "onPositionChange" }) }];
  };
  return [
    { label: "press", to: to(dragging ? {} : { dragging: true, called: "onDragStart" }) },
    ...(dragging
      ? []
      : ["pressDisabled", "pressExcluded", "pressOtherButton", "arrowDisabled"].map((label) => ({
          label,
          to: to({}),
        }))),
    ...windowMoves.map((pointer) => ({
      label: `move_${pointer.x}_${pointer.y}`,
      to: dragging
        ? to({
            ...movedTo(position, pointer, axis, roomFor(size)),
            called: "onPositionChange",
          })
        : to({}),
    })),
    ...["release", "disable"].map((label) => ({ label, to: to(ended) })),
    {
      label: "replaceElement",
      to: to({
        ...keep(firstPlace, roomFor(size)),
        dragging: false,
        called: dragging ? "onPositionChange onDragEnd" : "onPositionChange",
      }),
    },
    ...arrowKeys.flatMap(arrow),
    { label: "askLeft", to: asked({ left: 0 }) },
    { label: "askRight", to: asked({ right: 0 }) },
    { label: "askBottom", to: asked({ bottom: 0 }) },
    kept("constrain", { constrained: !constrained }, roomFor(size, !constrained)),
    kept("resize", { size: otherSize }, roomFor(otherSize)),
    kept("resizeViewport", { viewport: otherViewport }, roomFor(size, constrained, otherViewport)),
  ];
}
