import { clampTo } from "#/src/slider-values.ts";

type MeterRange = {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly low?: number | undefined;
  readonly high?: number | undefined;
  readonly optimum?: number | undefined;
};

export type MeterTone = "good" | "fair" | "poor";

export function meterShare({ value, min, max }: Pick<MeterRange, "value" | "min" | "max">): number {
  if (max <= min) return value >= min ? 100 : 0;
  return ((clampTo(value, { from: min, to: max }) - min) / (max - min)) * 100;
}

export function meterTone(range: MeterRange): MeterTone | undefined {
  if (range.low === undefined && range.high === undefined) return undefined;
  const { min } = range;
  const max = Math.max(min, range.max);
  const low = clampTo(range.low ?? min, { from: min, to: max });
  const high = clampTo(range.high ?? max, { from: low, to: max });
  const optimum = clampTo(range.optimum ?? (min + max) / 2, { from: min, to: max });
  const value = clampTo(range.value, { from: min, to: max });
  if (optimum < low) {
    if (value <= low) return "good";
    return value <= high ? "fair" : "poor";
  }
  if (optimum > high) {
    if (value >= high) return "good";
    return value >= low ? "fair" : "poor";
  }
  return low <= value && value <= high ? "good" : "fair";
}
