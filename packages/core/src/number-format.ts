export type ThousandsGroupStyle = "thousand" | "lakh" | "wan" | "none";

export type NumberLayout = {
  readonly allowNegative: boolean;
  readonly decimalScale: number | undefined;
  readonly decimalSeparator: string;
  readonly fixedDecimalScale: boolean;
  readonly prefix: string;
  readonly suffix: string;
  readonly thousandsGroupStyle: ThousandsGroupStyle;
  readonly thousandSeparator: string;
};

export type DecimalLayout = Pick<NumberLayout, "decimalScale" | "fixedDecimalScale">;

export type Decimal = {
  readonly negative: boolean;
  readonly integer: string;
  readonly fraction: string | undefined;
};

const decimalText = /^\s*([+-]?)(?=\.?\d)(\d*)(?:\.(\d*))?(?:e([+-]?\d{1,3}))?\s*$/iu;

const groupEnds = {
  thousand: /\d(?=(?:\d{3})+$)/g,
  lakh: /\d(?=(?:\d{2})*\d{3}$)/g,
  wan: /\d(?=(?:\d{4})+$)/g,
} as const;

function movedPoint(integer: string, fraction: string, places: number): Omit<Decimal, "negative"> {
  const padded = fraction.padEnd(places, "0");
  const digits = "0".repeat(Math.max(0, -places)) + integer + padded;
  const point = digits.length - padded.length + places;
  return {
    integer: digits.slice(0, point).replace(/^0+(?=\d)/, "") || "0",
    fraction: digits.slice(point) || undefined,
  };
}

export function parsedDecimal(text: string): Decimal | undefined {
  const [matched, sign, integer, fraction, exponent] = decimalText.exec(text) ?? [];
  if (matched === undefined) return undefined;
  const negative = sign === "-";
  return exponent === undefined
    ? { negative, integer, fraction }
    : { negative, ...movedPoint(integer, fraction ?? "", Number(exponent)) };
}

function rounded(decimal: Decimal, scale: number): Decimal {
  const { fraction = "" } = decimal;
  if (fraction.length <= scale) return decimal;
  const integer = decimal.integer || "0";
  const step = fraction.charAt(scale) >= "5" ? 1n : 0n;
  const digits = String(BigInt(integer + fraction.slice(0, scale)) + step).padStart(
    integer.length + scale,
    "0",
  );
  const point = digits.length - scale;
  return { ...decimal, integer: digits.slice(0, point), fraction: digits.slice(point) };
}

export function readFrom(
  text: string,
  { decimalSeparator, prefix, suffix }: NumberLayout,
): Decimal | undefined {
  const isSigned = text.startsWith("-") && !prefix.startsWith("-");
  const unsigned = isSigned ? text.slice(1) : text;
  const start = unsigned.startsWith(prefix) ? prefix.length : 0;
  const end = suffix !== "" && unsigned.endsWith(suffix) ? -suffix.length : undefined;
  const body = unsigned.slice(start, end);
  if (!/\d/.test(body)) return undefined;
  const [integer, ...rest] = body.split(decimalSeparator);
  const minuses = (isSigned ? "-" : "") + body.replaceAll(/[^-]/g, "");
  const digitsOf = (part: string) => part.replaceAll(/\D/g, "");
  return {
    negative: minuses === "-",
    integer: digitsOf(integer),
    fraction: rest.length === 0 ? undefined : rest.map(digitsOf).join(""),
  };
}

function read(value: number | string, layout: NumberLayout): Decimal | undefined {
  if (typeof value === "number" && !Number.isFinite(value)) return undefined;
  const text = String(value);
  return parsedDecimal(text) ?? readFrom(text, layout);
}

export function withinScale(
  decimal: Decimal,
  { decimalScale = Infinity, fixedDecimalScale }: DecimalLayout,
): Decimal {
  if (!Number.isFinite(decimalScale)) return decimal;
  const scale = Math.max(0, Math.trunc(decimalScale));
  const { fraction, ...rest } = rounded(decimal, scale);
  if (scale === 0) return { ...rest, fraction: undefined };
  return { ...rest, fraction: fixedDecimalScale ? (fraction ?? "").padEnd(scale, "0") : fraction };
}

function grouped(
  integer: string,
  { decimalSeparator, thousandsGroupStyle, thousandSeparator }: NumberLayout,
): string {
  if (thousandsGroupStyle === "none") return integer;
  if (thousandSeparator === "" || thousandSeparator === decimalSeparator) return integer;
  const significant = integer.replace(/^0+/, "");
  const zeros = integer.slice(0, integer.length - significant.length);
  return (
    zeros +
    significant.replace(groupEnds[thousandsGroupStyle], (digit) => digit + thousandSeparator)
  );
}

export function separatorOf(given: string | boolean): string {
  if (typeof given === "string") return given;
  return given ? "," : "";
}

export function decimalOf(value: number, layout: DecimalLayout): Decimal {
  const [digits, exponent = 0] = String(Math.abs(value)).split("e");
  const [integer, fraction = ""] = digits.split(".");
  const negative = String(value).startsWith("-");
  return withinScale({ negative, ...movedPoint(integer, fraction, Number(exponent)) }, layout);
}

export function writtenDecimal(decimal: Decimal, layout: NumberLayout): string {
  const { allowNegative, decimalSeparator, prefix, suffix } = layout;
  const { negative, integer, fraction } = decimal;
  const sign = negative && allowNegative && !prefix.startsWith("-") ? "-" : "";
  return `${sign}${prefix}${grouped(integer, layout)}${fraction === undefined ? "" : decimalSeparator + fraction}${suffix}`;
}

export function formatNumber(value: number | string | undefined, layout: NumberLayout): string {
  const decimal = value === undefined ? undefined : read(value, layout);
  return decimal === undefined ? "" : writtenDecimal(withinScale(decimal, layout), layout);
}
