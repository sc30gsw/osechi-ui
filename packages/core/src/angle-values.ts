import { normalizeRadialValue } from "@osechi/primitives";
import type { SliderMove } from "#/src/slider-values.ts";

type AngleRuler = {
  readonly step: number;
  readonly largeStep: number;
  readonly stops?: readonly number[];
};

const fullTurn = 360;

export function usableStep(step: number): number {
  return step || 1;
}

export function lastStep(step: number): number {
  return normalizeRadialValue((Math.ceil(fullTurn / step) - 1) * step, step);
}

export function withinATurn(angle: number): number {
  return angle >= 0 && angle < fullTurn ? angle : ((angle % fullTurn) + fullTurn) % fullTurn;
}

export function stopsOf(marks: readonly { readonly value: number }[]): readonly number[] {
  return marks.map(({ value }) => value).toSorted((one, other) => one - other);
}

function distance(one: number, other: number): number {
  const apart = Math.abs(one - other) % fullTurn;
  return Math.min(apart, fullTurn - apart);
}

export function nearestStop(value: number, stops: readonly number[]): number | undefined {
  const [nearest] = stops.toSorted((one, other) => distance(one, value) - distance(other, value));
  return nearest;
}

function stopAfter(value: number, move: SliderMove, stops: readonly number[]): number | undefined {
  if (move === "first") return stops[0];
  if (move === "last") return stops.at(-1);
  return move.toward === 1
    ? (stops.find((stop) => stop > value) ?? stops[0])
    : (stops.findLast((stop) => stop < value) ?? stops.at(-1));
}

export function angleAfter(value: number, move: SliderMove, ruler: AngleRuler): number | undefined {
  if (ruler.stops !== undefined) return stopAfter(value, move, ruler.stops);
  if (move === "first") return 0;
  if (move === "last") return lastStep(ruler.step);
  const next = value + move.toward * ruler[move.by];
  if (next < 0) return lastStep(ruler.step);
  return next >= fullTurn ? 0 : normalizeRadialValue(next, ruler.step);
}
