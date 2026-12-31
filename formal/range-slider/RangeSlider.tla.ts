import { TLA } from "tla";
import {
  endAfter,
  endNear,
  pairAfter,
  type SliderEnd,
  type SliderPair,
} from "#/packages/core/src/slider-pair.ts";
import type { SliderRuler } from "#/packages/core/src/slider-values.ts";

type Value = 0 | 1 | 2 | 3;
type Reach = "step" | "marks";

let reach!: Reach;
let minRange!: 0 | 1 | 2;
let maxRange!: 2 | 3;
let pushOnOverlap!: boolean;
let from: Value = 0;
let to: Value = 2;
type Held = SliderEnd | "undecided" | "none";

let held: Held = "none";
let origin: Value = 0;

const ruler = (): SliderRuler => ({
  shown: { from: 0, to: 3 },
  reached: { from: 0, to: 3 },
  step: 1,
  largeStep: 10,
  decimals: 0,
  stops: reach === "marks" ? [0, 1, 3] : undefined,
});

const pair = (): SliderPair => [from, to];

const stops = () => (reach === "marks" ? [0, 1, 3] : [0, 1, 2, 3]);

const mayStandAt = (lower: number, upper: number) =>
  reach === "marks" ? lower < upper : upper - lower >= minRange && upper - lower <= maxRange;

const mayHold = (end: SliderEnd, own: number, other: number) =>
  end === 0 ? mayStandAt(own, other) : mayStandAt(other, own);

const isNearest = (value: number, wanted: number, choices: readonly number[]) =>
  choices.every((choice) => Math.abs(value - wanted) <= Math.abs(choice - wanted));

const ask = (end: SliderEnd, asked: number) => {
  const before = pair();
  const next = pairAfter(before, end, asked, ruler(), { minRange, maxRange, pushOnOverlap });
  const other = before[1 - end] as number;
  const others = pushOnOverlap ? stops() : [other];
  const own = next[end];
  const reachable = [...stops(), before[end]].filter((stop) =>
    others.some((held) => mayHold(end, stop, held)),
  );
  if (!isNearest(own, asked, reachable)) throw new Error("aThumbGoesAsNearAsItMay");
  const left = others.filter((held) => mayHold(end, own, held));
  if (!isNearest(next[1 - end] as number, other, left)) {
    throw new Error("theOtherThumbMovesNoMoreThanItMust");
  }
  from = next[0] as Value;
  to = next[1] as Value;
};

const checkTaken = (end: SliderEnd | undefined, at: Value) => {
  if (from !== to) {
    if (!isNearest(end === 0 ? from : to, at, [from, to])) {
      throw new Error("aPressTakesTheNearerThumb");
    }
    return;
  }
  const leaves = at !== from && Math.sign(at - from) === Math.sign(at - origin);
  if ((end !== undefined) !== leaves) {
    throw new Error("aSharedValueIsLeftOnlyByADragAwayFromIt");
  }
};

const dragHeldTo = (at: Value) => {
  const taken = held === 0 || held === 1 ? held : undefined;
  const end = taken ?? endNear(pair(), { at, pointed: at, origin });
  if (taken === undefined) checkTaken(end, at);
  held = end ?? "undecided";
  if (end !== undefined) {
    origin = 0;
    ask(end, at);
  }
};

const isOffTheMarks = (value: Value) => reach === "marks" && value === 2;

export const press = (at: Value) => {
  if (held !== "none" || isOffTheMarks(at)) return;
  origin = from;
  dragHeldTo(at);
};

export const pressThumb = (end: SliderEnd, at: Value) => {
  if (held !== "none" || isOffTheMarks(at)) return;
  if (from !== to) held = end;
  origin = at;
  dragHeldTo(at);
};

export const dragTo = (at: Value) => {
  if (held === "none" || isOffTheMarks(at)) return;
  dragHeldTo(at);
};

type Move = "first" | "last" | "up" | "down";

const wantedBy = (end: SliderEnd, move: Move): number => {
  const [own, other] = end === 0 ? [from, to] : [to, from];
  if (move === "up") return stops().find((stop) => stop > own) ?? own;
  if (move === "down") return stops().findLast((stop) => stop < own) ?? own;
  if (move === (end === 0 ? "first" : "last")) return end === 0 ? 0 : 3;
  const free = stops().filter((stop) => mayHold(end, stop, other));
  return end === 0 ? Math.max(...free) : Math.min(...free);
};

export const key = (end: SliderEnd, move: Move) => {
  const asked = endAfter(
    pair(),
    end,
    move === "up" ? { by: "step", toward: 1 } : move === "down" ? { by: "step", toward: -1 } : move,
    ruler(),
    minRange,
  );
  if (asked !== wantedBy(end, move)) throw new Error("aKeyAsksForTheNextStopOrAnEnd");
  ask(end, asked);
};

export const release = () => {
  held = "none";
  origin = 0;
};

export const theValuesStayInReach = () => from >= 0 && to <= 3;

export const theLowerValueStaysBelowTheUpper = () => from <= to;

export const theRangeKeepsItsLimits = () =>
  reach === "marks" || (to - from >= minRange && to - from <= maxRange);

export const twoThumbsNeverShareAMark = () => reach === "step" || from < to;

export const oneThumbStaysWithoutAPush = TLA.always(
  (before: { from: Value; to: Value }) => pushOnOverlap || before.from === from || before.to === to,
);

export const aDragKeepsItsThumb = TLA.always(
  (before: { held: Held }) =>
    before.held === "none" ||
    before.held === "undecided" ||
    held === "none" ||
    before.held === held,
);

export const aPressOnASharedValueMovesNothing = TLA.always(
  (before: { from: Value; to: Value; held: Held }) =>
    before.held !== "none" ||
    held !== "undecided" ||
    (before.from === from && before.to === to && from === to),
);

export const aDragFromASharedValueMovesTheThumbOnItsSide = TLA.always(
  (before: { from: Value; to: Value; held: Held }) =>
    before.held !== "undecided" ||
    before.from !== before.to ||
    held === "none" ||
    held === "undecided" ||
    (held === 0 ? from <= before.from : to >= before.to),
);
