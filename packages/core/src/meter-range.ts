type MeterRange = {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly low?: number | undefined;
  readonly high?: number | undefined;
  readonly optimum?: number | undefined;
};

export type MeterTone = "good" | "fair" | "poor";

const within = (value: number, from: number, to: number) => Math.max(from, Math.min(to, value));

export function meterShare({ value, min, max }: Pick<MeterRange, "value" | "min" | "max">): number {
  if (max <= min) return value >= max ? 100 : 0;
  return ((within(value, min, max) - min) / (max - min)) * 100 || 0;
}

export function meterTone(range: MeterRange): MeterTone | undefined {
  if (range.low === undefined && range.high === undefined) return undefined;
  const { min } = range;
  const max = Math.max(min, range.max);
  const low = within(range.low ?? min, min, max);
  const high = within(range.high ?? max, low, max);
  const optimum = within(range.optimum ?? (min + max) / 2, min, max);
  const value = within(range.value, min, max);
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
