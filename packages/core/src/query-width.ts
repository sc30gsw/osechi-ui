import { pixelsPerRem } from "#/src/style-prop-table.ts";

const units = ["rem", "px", "em"] as const;
const fractionLeadingZeros = ["", "0", "00", "000"] as const;
const unsignedInteger = "(?:0|[1-9]\\d*)";
const fractionDigits = `0{0,${fractionLeadingZeros.length - 1}}${unsignedInteger}`;
const widthPattern = new RegExp(
  `^(${unsignedInteger}(?:\\.${fractionDigits})?|\\.${fractionDigits})(${units.join("|")})$`,
);

type NonZeroDigit = "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";
type UnsignedInteger = `${bigint}` & (`${NonZeroDigit}${string}` | "0");
type FractionDigits = `${(typeof fractionLeadingZeros)[number]}${UnsignedInteger}`;
type Unit = (typeof units)[number];

/**
 * A width that a breakpoint or a value keyed for container queries applies from: a non-negative
 * decimal length in `rem`, `px` or `em` with no space, such as `"40em"` or `"2.5rem"`.
 */
export type QueryWidth =
  | `${UnsignedInteger}${Unit}`
  | `${UnsignedInteger}.${FractionDigits}${Unit}`
  | `.${FractionDigits}${Unit}`;

export function widthOf(written: string): { amount: number; unit: Unit } | undefined {
  const [, amount, given] = widthPattern.exec(written) ?? [];
  const unit = units.find((found) => found === given);
  return amount === undefined || unit === undefined ? undefined : { amount: Number(amount), unit };
}

export function isQueryWidth(written: string): boolean {
  return widthOf(written) !== undefined;
}

export function ownWidthOf(key: string): string | undefined {
  return [key, `${key}px`].find(isQueryWidth);
}

export function pixelsOf(width: string): number {
  const { amount = 0, unit = "px" } = widthOf(width) ?? {};
  return amount * (unit === "px" ? 1 : pixelsPerRem);
}
