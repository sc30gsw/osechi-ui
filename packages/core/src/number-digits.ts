import { type Decimal, parsedDecimal } from "#/src/number-format.ts";

export function decimalIn(digits: string): Decimal {
  const negative = digits.startsWith("-");
  const [integer = "", fraction] = digits.slice(negative ? 1 : 0).split(".");
  return { negative, integer, fraction };
}

export function digitsOf({ negative, integer, fraction }: Decimal): string {
  return `${negative ? "-" : ""}${integer}${fraction === undefined ? "" : `.${fraction}`}`;
}

export function plainDigits(value: number | bigint): string {
  const decimal = parsedDecimal(String(value));
  return decimal === undefined ? "" : digitsOf(decimal);
}

export function floatOf(digits: string): number | undefined {
  return /\d/.test(digits) ? Number(digits) : undefined;
}
