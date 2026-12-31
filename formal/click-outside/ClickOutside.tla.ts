import { TLA } from "tla";
import {
  type PressSignal,
  type PressStarts,
  startedOutside,
  startsAfter,
} from "#/packages/primitives/src/internal-press-decisions.ts";

type Pointer = "first" | "second";
type Start = "none" | "inside" | "outside" | "left";
type Target = "stays" | "gone";

let start: Record<Pointer, Start> = { first: "none", second: "none" };
let called = false;

const numberOf = (pointer: Pointer) => (pointer === "first" ? 1 : 2);

const isOnPage = (target: Target) => target === "stays";

const pressOf = (from: Start) => ({
  target: from === "left" ? ("gone" as const) : ("stays" as const),
  outside: from !== "inside",
});

const startsNow = (): PressStarts<Target> => {
  const starts = new Map<number, ReturnType<typeof pressOf>>();
  if (start.first !== "none") starts.set(1, pressOf(start.first));
  if (start.second !== "none") starts.set(2, pressOf(start.second));
  return starts;
};

const startIn = (starts: PressStarts<Target>, pointer: Pointer): Start => {
  const press = starts.get(numberOf(pointer));
  if (press === undefined) return "none";
  if (!press.outside) return "inside";
  return isOnPage(press.target) ? "outside" : "left";
};

const hold = (starts: PressStarts<Target>, pointer: Pointer, expected: Start) => {
  start = { first: startIn(starts, "first"), second: startIn(starts, "second") };
  if (start[pointer] !== expected) throw new Error("aPressStartsWhereItWentDown");
};

const down = (pointer: Pointer, outside: boolean): PressSignal<Target> => ({
  type: "down",
  pointer: numberOf(pointer),
  start: { target: "stays", outside },
});

const end = (pointer: Pointer) => {
  hold(startsAfter(startsNow(), { type: "end", pointer: numberOf(pointer) }), pointer, "none");
  called = false;
};

export const downInside = (pointer: Pointer) => {
  hold(startsAfter(startsNow(), down(pointer, false)), pointer, "inside");
  called = false;
};

export const downHidden = (pointer: Pointer) => {
  const seenOutside = startsAfter(startsNow(), down(pointer, true));
  const signal = { type: "downInside", pointer: numberOf(pointer) } as const;
  hold(startsAfter(seenOutside, signal), pointer, "inside");
  called = false;
};

export const downOutside = (pointer: Pointer) => {
  hold(startsAfter(startsNow(), down(pointer, true)), pointer, "outside");
  called = false;
};

export const targetLeaves = (pointer: Pointer) => {
  if (start[pointer] !== "outside") return;
  start = pointer === "first" ? { ...start, first: "left" } : { ...start, second: "left" };
  called = false;
};

export const upInside = (pointer: Pointer) => end(pointer);

export const upOutside = (pointer: Pointer) => {
  const from = start[pointer];
  const calls = startedOutside(startsNow().get(numberOf(pointer)), isOnPage);
  end(pointer);
  called = calls;
  if (calls !== (from === "outside")) {
    throw new Error("onlyAPressThatStartedOutsideAndEndsThereCalls");
  }
};

export const upStopped = (pointer: Pointer) => end(pointer);

export const cancel = (pointer: Pointer) => end(pointer);

type Before = { start: Record<Pointer, Start> };

export const onlyAPressThatStartedOutsideCalls = TLA.always(
  (before: Before) =>
    !called ||
    (before.start.first === "outside" && start.first === "none") ||
    (before.start.second === "outside" && start.second === "none"),
);

export const aPointerNeverMovesAnother = TLA.always(
  (before: Before) => before.start.first === start.first || before.start.second === start.second,
);
