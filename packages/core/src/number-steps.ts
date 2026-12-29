import { plainDigits } from "#/src/number-text.ts";

export type NumberBound = number | bigint;

export type NumberBounds = {
  readonly min: NumberBound | undefined;
  readonly max: NumberBound | undefined;
};

export type StepDirection = "increment" | "decrement";

type StepRules = NumberBounds & {
  readonly startValue: NumberBound;
  readonly isBigInt: boolean;
};

export type Stepped = {
  readonly value: NumberBound;
  readonly passed: "min" | "max" | undefined;
};

const isBigInt = (value: NumberBound) => typeof value === "bigint";

type Units = { readonly units: bigint; readonly scale: number };

function unitsOf(digits: string): Units | undefined {
  const [, sign, integer = "", fraction = ""] = /^(-?)(\d*)\.?(\d*)$/.exec(digits) ?? [];
  if (integer + fraction === "") return undefined;
  return { units: BigInt(`${sign}0${integer}${fraction}`), scale: fraction.length };
}

const boundOf = (bound: NumberBound | undefined) =>
  bound === undefined ? undefined : unitsOf(plainDigits(bound));

const atScale = ({ units, scale }: Units, to: number) => units * 10n ** BigInt(to - scale);

function compared(left: Units, right: Units): number {
  const scale = Math.max(left.scale, right.scale);
  return Number(atScale(left, scale) - atScale(right, scale));
}

function valueOfUnits({ units, scale }: Units, isBigInt: boolean): NumberBound {
  if (isBigInt) return units / 10n ** BigInt(scale);
  const digits = String(units < 0n ? -units : units).padStart(scale + 1, "0");
  const point = digits.length - scale;
  return Number(`${units < 0n ? "-" : ""}${digits.slice(0, point)}.${digits.slice(point)}`);
}

function passedBound(value: Units, { min, max }: NumberBounds): "min" | "max" | undefined {
  const [least, most] = [boundOf(min), boundOf(max)];
  if (most !== undefined && compared(value, most) > 0) return "max";
  return least !== undefined && compared(value, least) < 0 ? "min" : undefined;
}

function keptWithin(value: Units, bounds: NumberBounds): Units {
  const passed = passedBound(value, bounds);
  return (passed && boundOf(bounds[passed])) || value;
}

const isTooLong = (value: Units, isBigInt: boolean) =>
  !isBigInt && compared(value, { units: BigInt(Number.MAX_SAFE_INTEGER), scale: 0 }) >= 0;

export function canStep(digits: string, isBigInt: boolean): boolean {
  const value = unitsOf(digits);
  return value === undefined || !isTooLong(value, isBigInt);
}

export function steppedNumber(
  digits: string,
  direction: StepDirection,
  step: NumberBound,
  { startValue, isBigInt, ...bounds }: StepRules,
): Stepped | undefined {
  const from = unitsOf(digits);
  const by = boundOf(step);
  if (by === undefined || !canStep(digits, isBigInt)) return undefined;
  const start = boundOf(startValue) ?? { units: 0n, scale: 0 };
  if (from === undefined) {
    return { value: valueOfUnits(keptWithin(start, bounds), isBigInt), passed: undefined };
  }
  const scale = Math.max(from.scale, by.scale);
  const change = direction === "increment" ? atScale(by, scale) : -atScale(by, scale);
  const next = { units: atScale(from, scale) + change, scale };
  const end = direction === "increment" ? "max" : "min";
  const passed = passedBound(next, { min: undefined, max: undefined, [end]: bounds[end] });
  const bound = passed && boundOf(bounds[passed]);
  return { value: valueOfUnits(bound ?? next, isBigInt), passed };
}

export function largeStepOf(step: NumberBound): NumberBound {
  const units = boundOf(step);
  return units === undefined
    ? step
    : valueOfUnits({ ...units, units: units.units * 10n }, isBigInt(step));
}

export function isAtBound(digits: string, end: "min" | "max", bounds: NumberBounds): boolean {
  const value = unitsOf(digits);
  const bound = boundOf(bounds[end]);
  if (value === undefined || bound === undefined) return false;
  return end === "max" ? compared(value, bound) >= 0 : compared(value, bound) <= 0;
}

export const isWithin = (digits: string, bounds: NumberBounds): boolean => {
  const value = unitsOf(digits);
  return value === undefined || passedBound(value, bounds) === undefined;
};

type LeavingRules = NumberBounds & {
  readonly clamps: boolean;
  readonly trims: boolean;
  readonly allowLeadingZeros: boolean;
  readonly isBigInt: boolean;
};

export function numberOnLeaving(
  digits: string,
  { clamps, trims, allowLeadingZeros, isBigInt, ...bounds }: LeavingRules,
): string {
  const value = unitsOf(digits);
  if (value === undefined) return "";
  const passed = clamps ? passedBound(value, bounds) : undefined;
  const bound = passed && bounds[passed];
  if (bound !== undefined) return plainDigits(bound);
  const withoutZeros = trims || !allowLeadingZeros ? digits.replace(/^(-?)0+(?=\d)/, "$1") : digits;
  if (trims && value.units === 0n) return "0";
  if (!trims || isBigInt || !/\.\d/.test(withoutZeros)) return withoutZeros;
  return withoutZeros.replace(/\.?0+$/, "").replace(/^(-?)(?=\.|$)/, "$10");
}
