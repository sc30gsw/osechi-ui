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

type Decimal = {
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
  const digits = integer + fraction;
  const point = integer.length + places;
  if (point <= 0) return { integer: "0", fraction: "0".repeat(-point) + digits };
  if (point >= digits.length) return { integer: digits.padEnd(point, "0"), fraction: undefined };
  return { integer: digits.slice(0, point), fraction: digits.slice(point) };
}

function parsedDecimal(text: string): Decimal | undefined {
  const [matched, sign, integer = "", fraction, exponent] = decimalText.exec(text) ?? [];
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
  const [carry, kept] = Number(`0.${fraction}`).toFixed(scale).split(".");
  const raised =
    carry === "1" ? String(BigInt(integer) + 1n).padStart(integer.length, "0") : integer;
  return { ...decimal, integer: raised, fraction: kept };
}

function readFrom(text: string, { decimalSeparator, prefix, suffix }: NumberLayout): Decimal {
  const negative = text.startsWith("-") && !prefix.startsWith("-");
  const unsigned = negative ? text.slice(1) : text;
  const start = unsigned.startsWith(prefix) ? prefix.length : 0;
  const end = suffix !== "" && unsigned.endsWith(suffix) ? -suffix.length : undefined;
  const body = unsigned.slice(start, end);
  const [integer = "", ...rest] = body.split(decimalSeparator);
  const digitsOf = (part: string) => part.replaceAll(/\D/g, "");
  return {
    negative: negative !== (body.split("-").length === 2),
    integer: digitsOf(integer),
    fraction: rest.length === 0 ? undefined : digitsOf(rest.join("")),
  };
}

function decimalOf(value: number | string, layout: NumberLayout): Decimal | undefined {
  if (typeof value === "number" && !Number.isFinite(value)) return undefined;
  const isNumeric = typeof value === "number" || !/\d/.test(layout.prefix + layout.suffix);
  const parsed = isNumeric ? parsedDecimal(String(value)) : undefined;
  if (parsed === undefined) return readFrom(String(value), layout);
  return layout.decimalScale === undefined ? parsed : rounded(parsed, layout.decimalScale);
}

function fractionShown(
  fraction: string | undefined,
  { decimalScale, fixedDecimalScale }: NumberLayout,
): string | undefined {
  if (decimalScale === undefined) return fraction;
  if (decimalScale <= 0) return undefined;
  if (fixedDecimalScale) return (fraction ?? "").slice(0, decimalScale).padEnd(decimalScale, "0");
  return fraction?.slice(0, decimalScale);
}

function grouped(
  integer: string,
  { thousandsGroupStyle, thousandSeparator }: NumberLayout,
): string {
  if (thousandSeparator === "" || thousandsGroupStyle === "none") return integer;
  const significant = integer.replace(/^0+/, "");
  const zeros = integer.slice(0, integer.length - significant.length);
  return zeros + significant.replace(groupEnds[thousandsGroupStyle], `$&${thousandSeparator}`);
}

export function formatNumber(value: number | string, layout: NumberLayout): string {
  const { allowNegative, decimalSeparator, prefix, suffix, thousandSeparator } = layout;
  if (thousandSeparator === decimalSeparator) {
    throw new Error(
      `thousandSeparator and decimalSeparator are both "${decimalSeparator}", so a reader cannot tell them apart. Give one of them another character.`,
    );
  }
  const decimal = decimalOf(value, layout);
  if (decimal === undefined) return "";
  const { negative, integer, fraction } = decimal;
  const sign = negative && allowNegative && !prefix.startsWith("-") ? "-" : "";
  const point = fractionShown(fraction, layout);
  if (integer === "" && fraction === undefined) return sign;
  return `${sign}${prefix}${grouped(integer, layout)}${point === undefined ? "" : decimalSeparator + point}${suffix}`;
}
