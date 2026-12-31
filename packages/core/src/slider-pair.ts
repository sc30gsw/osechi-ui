import {
  clampTo,
  decimalsOf,
  type SliderMove,
  type SliderRuler,
  valueAfter,
} from "#/src/slider-values.ts";

export type SliderPair = readonly [from: number, to: number];

export type SliderEnd = 0 | 1;

export type PairLimits = {
  readonly minRange: number;
  readonly maxRange: number;
  readonly pushOnOverlap: boolean;
};

type Stops = readonly number[];

const shifted = (value: number, by: number) =>
  Number((value + by).toFixed(Math.max(decimalsOf(value), decimalsOf(by))));

const placed = (end: SliderEnd, own: number, other: number): SliderPair =>
  end === 0 ? [own, other] : [other, own];

const outwardStop = (end: SliderEnd, from: number, stops: Stops) =>
  end === 0 ? stops.findLast((stop) => stop < from) : stops.find((stop) => stop > from);

const inwardStop = (end: SliderEnd, from: number, stops: Stops) =>
  outwardStop(end === 0 ? 1 : 0, from, stops);

const isShortOf = (end: SliderEnd, value: number, limit: number) =>
  end === 0 ? value < limit : value > limit;

function pairOnStops(
  pair: SliderPair,
  end: SliderEnd,
  to: number,
  stops: Stops,
  pushes: boolean,
): SliderPair {
  const other = pair[end === 0 ? 1 : 0];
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

export function pairAfter(
  pair: SliderPair,
  end: SliderEnd,
  to: number,
  { reached, stops }: Pick<SliderRuler, "reached" | "stops">,
  { minRange, maxRange, pushOnOverlap }: PairLimits,
): SliderPair {
  if (stops !== undefined) return pairOnStops(pair, end, to, stops, pushOnOverlap);
  const [own, other] = end === 0 ? pair : [pair[1], pair[0]];
  const inward = end === 0 ? 1 : -1;
  if (!pushOnOverlap) {
    const closest = shifted(other, -inward * minRange);
    const furthest = shifted(other, -inward * maxRange);
    const isCloser = isShortOf(end, own, to);
    if (isShortOf(end, closest, to) && (isCloser || !isShortOf(end, closest, own))) {
      return placed(end, isShortOf(end, own, closest) ? closest : own, other);
    }
    if (isShortOf(end, to, furthest) && (!isCloser || !isShortOf(end, own, furthest))) {
      return placed(end, isShortOf(end, furthest, own) ? furthest : own, other);
    }
    return placed(end, to, other);
  }
  const wall = end === 0 ? reached.to : reached.from;
  const last = clampTo(shifted(wall, -inward * minRange), reached);
  const next = isShortOf(end, last, to) ? last : to;
  const nearest = shifted(next, inward * minRange);
  const farthest = shifted(next, inward * maxRange);
  const span = end === 0 ? { from: nearest, to: farthest } : { from: farthest, to: nearest };
  return placed(end, next, clampTo(clampTo(other, span), reached));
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
  const other = pair[end === 0 ? 1 : 0];
  if (ruler.stops !== undefined) return outwardStop(end, other, ruler.stops);
  return clampTo(shifted(other, end === 0 ? -minRange : minRange), ruler.reached);
}

export function endNear([from, to]: SliderPair, value: number): SliderEnd | undefined {
  if (from === to) return value === from ? undefined : value > to ? 1 : 0;
  return Math.abs(value - to) < Math.abs(value - from) ? 1 : 0;
}
