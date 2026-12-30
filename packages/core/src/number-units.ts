import { plainDigits } from "#/src/number-digits.ts";

export type NumberBound = number | bigint;

export const isBigInt = (value: unknown) => typeof value === "bigint";

export type Units = { readonly units: bigint; readonly scale: number };

export function unitsOf(digits: string): Units | undefined {
  const [, sign, integer = "", fraction = ""] = /^(-?)(\d*)\.?(\d*)$/.exec(digits) ?? [];
  if (integer + fraction === "") return undefined;
  return { units: BigInt(`${sign}0${integer}${fraction}`), scale: fraction.length };
}

export const boundOf = (bound: NumberBound | undefined) =>
  bound === undefined ? undefined : unitsOf(plainDigits(bound));

export const atScale = ({ units, scale }: Units, to: number) => units * 10n ** BigInt(to - scale);

export function compared(left: Units, right: Units): number {
  const scale = Math.max(left.scale, right.scale);
  return Number(atScale(left, scale) - atScale(right, scale));
}

export function valueOfUnits({ units, scale }: Units, isBigInt: boolean): NumberBound {
  if (isBigInt) return units / 10n ** BigInt(scale);
  const digits = String(units < 0n ? -units : units).padStart(scale + 1, "0");
  const point = digits.length - scale;
  return Number(`${units < 0n ? "-" : ""}${digits.slice(0, point)}.${digits.slice(point)}`);
}

export function largeStepOf(step: NumberBound): NumberBound {
  const units = boundOf(step);
  return units === undefined
    ? step
    : valueOfUnits({ ...units, units: units.units * 10n }, isBigInt(step));
}
