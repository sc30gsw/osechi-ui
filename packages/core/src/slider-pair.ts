import {
  clampTo,
  decimalsOf,
  isWithin,
  type SliderMove,
  type SliderRuler,
  type Span,
  valueAfter,
} from "#/src/slider-values.ts";

export type SliderPair = readonly [from: number, to: number];

export type SliderEnd = 0 | 1;

export type PairLimits = {
  readonly minRange: number;
  readonly maxRange: number;
  readonly pushOnOverlap: boolean;
};

const otherOf = (end: SliderEnd): SliderEnd => (end === 0 ? 1 : 0);

type Stops = readonly number[];

const shifted = (value: number, by: number) =>
  Number((value + by).toFixed(Math.max(decimalsOf(value), decimalsOf(by))));

const placed = (end: SliderEnd, own: number, other: number): SliderPair =>
  end === 0 ? [own, other] : [other, own];

const outwardStop = (end: SliderEnd, from: number, stops: Stops) =>
  end === 0 ? stops.findLast((stop) => stop < from) : stops.find((stop) => stop > from);

const inwardStop = (end: SliderEnd, from: number, stops: Stops) =>
  outwardStop(otherOf(end), from, stops);

const isShortOf = (end: SliderEnd, value: number, limit: number) =>
  end === 0 ? value < limit : value > limit;

function pairOnStops(
  pair: SliderPair,
  end: SliderEnd,
  to: number,
  stops: Stops,
  pushes: boolean,
): SliderPair {
  const other = pair[otherOf(end)];
  if (isShortOf(end, to, other)) return placed(end, to, other);
  if (pushes) {
    const pushed = inwardStop(end, to, stops);
    if (pushed !== undefined) return placed(end, to, pushed);
    const before = outwardStop(end, to, stops);
    return before === undefined ? pair : placed(end, before, to);
  }
  const nearest = outwardStop(end, other, stops);
  return nearest !== undefined && isShortOf(end, pair[end], nearest)
    ? placed(end, nearest, other)
    : pair;
}

type PairStep = {
  readonly pair: SliderPair;
  readonly end: SliderEnd;
  readonly to: number;
  readonly reached: Span;
  readonly limits: PairLimits;
};

const inwardOf = (end: SliderEnd) => (end === 0 ? 1 : -1);

function pairStopped({ pair, end, to, reached, limits }: PairStep): SliderPair {
  const [own, other] = end === 0 ? pair : [pair[1], pair[0]];
  const isInward = isShortOf(end, own, to);
  const distance = isInward ? limits.minRange : limits.maxRange;
  const limit = shifted(other, -inwardOf(end) * distance);
  const way = isInward ? end : otherOf(end);
  if (!isShortOf(way, limit, to)) return placed(end, to, other);
  const isAhead = isShortOf(way, own, limit) && isWithin(limit, reached);
  return placed(end, isAhead ? limit : own, other);
}

function pairPushed({ pair, end, to, reached, limits }: PairStep): SliderPair {
  const other = pair[otherOf(end)];
  const inward = inwardOf(end);
  const wall = end === 0 ? reached.to : reached.from;
  const last = clampTo(shifted(wall, -inward * limits.minRange), reached);
  const next = isShortOf(end, last, to) ? last : to;
  const nearest = shifted(next, inward * limits.minRange);
  const farthest = shifted(next, inward * limits.maxRange);
  const span = end === 0 ? { from: nearest, to: farthest } : { from: farthest, to: nearest };
  return placed(end, next, isWithin(other, span) ? other : clampTo(clampTo(other, span), reached));
}

export function pairAfter(
  pair: SliderPair,
  end: SliderEnd,
  to: number,
  { reached, stops }: Pick<SliderRuler, "reached" | "stops">,
  limits: PairLimits,
): SliderPair {
  if (stops !== undefined) return pairOnStops(pair, end, to, stops, limits.pushOnOverlap);
  const step = { pair, end, to, reached, limits };
  return limits.pushOnOverlap ? pairPushed(step) : pairStopped(step);
}

export function endAfter(
  pair: SliderPair,
  end: SliderEnd,
  move: SliderMove,
  ruler: SliderRuler,
  minRange: number,
): number | undefined {
  const inward = end === 0 ? "last" : "first";
  if (move !== inward) return valueAfter(pair[end], move, ruler);
  const other = pair[otherOf(end)];
  if (ruler.stops !== undefined) return outwardStop(end, other, ruler.stops);
  return clampTo(shifted(other, end === 0 ? -minRange : minRange), ruler.reached);
}

type SliderPointer = {
  readonly at: number;
  readonly pointed: number;
  readonly origin: number | undefined;
};

export function endNear(
  [from, to]: SliderPair,
  { at, pointed, origin }: SliderPointer,
): SliderEnd | undefined {
  if (from !== to) return Math.abs(pointed - to) < Math.abs(pointed - from) ? 1 : 0;
  if (at === from) return undefined;
  const end = at > to ? 1 : 0;
  return origin === undefined || isShortOf(otherOf(end), origin, pointed) ? end : undefined;
}
