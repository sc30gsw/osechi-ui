import {
  endAfter,
  endNear,
  pairAfter,
  type SliderEnd,
  type SliderPair,
} from "#/packages/core/src/slider-pair.ts";
import { rulerOf } from "#/packages/core/src/slider-values.ts";

type Value = 0 | 1 | 2 | 3;
type Reach = "step" | "marks";

let reach!: Reach;
let minRange!: 0 | 1 | 2;
let maxRange!: 2 | 3;
let pushOnOverlap!: boolean;
let from: Value = 0;
let to: Value = 2;
let held: SliderEnd | "none" = "none";

const ruler = () =>
  rulerOf({
    min: 0,
    max: 3,
    step: 1,
    restrictToMarks: reach === "marks",
    marks: [{ value: 0 }, { value: 1 }, { value: 3 }],
  });

const pair = (): SliderPair => [from, to];

const ask = (end: SliderEnd, asked: number) => {
  const next = pairAfter(pair(), end, asked, ruler(), { minRange, maxRange, pushOnOverlap });
  from = next[0] as Value;
  to = next[1] as Value;
};

const isAMark = (value: Value) => value !== 2;

export const press = (at: Value) => {
  if (held !== "none" || (reach === "marks" && !isAMark(at))) return;
  held = endNear(pair(), at);
  ask(held, at);
};

export const dragTo = (at: Value) => {
  if (held === "none" || (reach === "marks" && !isAMark(at))) return;
  ask(held, at);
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
export const aDragKeepsItsThumb = (before: { held: SliderEnd | "none" }) =>
  before.held === "none" || held === "none" || before.held === held;
