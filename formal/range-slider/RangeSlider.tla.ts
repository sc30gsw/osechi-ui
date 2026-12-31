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

const ruler = (): SliderRuler => ({
  shown: { from: 0, to: 3 },
  reached: { from: 0, to: 3 },
  step: 1,
  largeStep: 10,
  decimals: 0,
  stops: reach === "marks" ? [0, 1, 3] : undefined,
});

const pair = (): SliderPair => [from, to];

const ask = (end: SliderEnd, asked: number) => {
  const next = pairAfter(pair(), end, asked, ruler(), { minRange, maxRange, pushOnOverlap });
  from = next[0] as Value;
  to = next[1] as Value;
};

const dragHeldTo = (at: Value) => {
  const end = held === 0 || held === 1 ? held : endNear(pair(), at);
  held = end ?? "undecided";
  if (end !== undefined) ask(end, at);
};

const isAMark = (value: Value) => value !== 2;

export const press = (at: Value) => {
  if (held !== "none" || (reach === "marks" && !isAMark(at))) return;
  dragHeldTo(at);
};

export const dragTo = (at: Value) => {
  if (held === "none" || (reach === "marks" && !isAMark(at))) return;
  dragHeldTo(at);
};

export const key = (end: SliderEnd, move: "first" | "last" | "up" | "down") => {
  const asked = endAfter(
    pair(),
    end,
    move === "up" ? { by: "step", toward: 1 } : move === "down" ? { by: "step", toward: -1 } : move,
    ruler(),
    minRange,
  );
  if (asked !== undefined) ask(end, asked);
};

export const release = () => {
  held = "none";
};

export const theValuesStayInReach = () => from >= 0 && to <= 3;

export const theLowerValueStaysBelowTheUpper = () => from <= to;

export const theRangeKeepsItsLimits = () =>
  reach === "marks" || (to - from >= minRange && to - from <= maxRange);

export const twoThumbsNeverShareAMark = () => reach === "step" || from < to;

/** @always */
export const oneThumbStaysWithoutAPush = (before: { from: Value; to: Value }) =>
  pushOnOverlap || before.from === from || before.to === to;

/** @always */
export const aDragKeepsItsThumb = (before: { held: Held }) =>
  before.held === "none" || before.held === "undecided" || held === "none" || before.held === held;

/** @always */
export const aPressOnASharedValueMovesNothing = (before: { from: Value; to: Value; held: Held }) =>
  before.held !== "none" ||
  held !== "undecided" ||
  (before.from === from && before.to === to && from === to);

/** @always */
export const aDragFromASharedValueMovesTheThumbOnItsSide = (before: {
  from: Value;
  to: Value;
  held: Held;
}) =>
  before.held !== "undecided" ||
  before.from !== before.to ||
  held === "none" ||
  held === "undecided" ||
  (held === 0 ? from <= before.from : to >= before.to);
