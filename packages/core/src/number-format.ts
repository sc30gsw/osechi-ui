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
  if (point >= digits.length) {
    return { integer: digits.padEnd(point, "0").replace(/^0+(?=\d)/, ""), fraction: undefined };
  }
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
  const step = fraction.charAt(scale) >= "5" ? 1n : 0n;
  const digits = String(BigInt(integer + fraction.slice(0, scale)) + step).padStart(
    integer.length + scale,
    "0",
  );
  const point = digits.length - scale;
  return { ...decimal, integer: digits.slice(0, point), fraction: digits.slice(point) };
}

function readFrom(text: string, { decimalSeparator, prefix, suffix }: NumberLayout): Decimal {
  const negative = text.startsWith("-") && !prefix.startsWith("-");
  const unsigned = negative ? text.slice(1) : text;
  const start = unsigned.startsWith(prefix) ? prefix.length : 0;
  const end = suffix !== "" && unsigned.endsWith(suffix) ? -suffix.length : undefined;
  const body = unsigned.slice(start, end);
  const [integer = "", ...rest] = body.split(decimalSeparator);
  const minuses = (negative ? "-" : "") + body.replaceAll(/[^-]/g, "");
  const digitsOf = (part: string) => part.replaceAll(/\D/g, "");
  return {
    negative: minuses === "-",
    integer: digitsOf(integer),
    fraction: rest.length === 0 ? undefined : digitsOf(rest.join("")),
  };
}

function decimalOf(value: number | string, layout: NumberLayout): Decimal | undefined {
  if (typeof value === "number" && !Number.isFinite(value)) return undefined;
  const text = String(value);
  const read = parsedDecimal(text) ?? readFrom(text, layout);
  if (layout.decimalScale === undefined || (read.integer === "" && read.fraction === undefined)) {
    return read;
  }
  const scale = Math.max(0, layout.decimalScale);
  const { fraction, ...decimal } = rounded(read, scale);
  if (scale === 0) return { ...decimal, fraction: undefined };
  const isFilled = layout.fixedDecimalScale;
  return { ...decimal, fraction: isFilled ? (fraction ?? "").padEnd(scale, "0") : fraction };
}

function grouped(
  integer: string,
  { decimalSeparator, thousandsGroupStyle, thousandSeparator }: NumberLayout,
): string {
  if (thousandsGroupStyle === "none") return integer;
  if (thousandSeparator === "" || thousandSeparator === decimalSeparator) return integer;
  const significant = integer.replace(/^0+/, "");
  const zeros = integer.slice(0, integer.length - significant.length);
  return zeros + significant.replace(groupEnds[thousandsGroupStyle], `$&${thousandSeparator}`);
}

export function formatNumber(value: number | string, layout: NumberLayout): string {
  const { allowNegative, decimalSeparator, prefix, suffix } = layout;
  const decimal = decimalOf(value, layout);
  if (decimal === undefined) return "";
  const { negative, integer, fraction } = decimal;
  const sign = negative && allowNegative && !prefix.startsWith("-") ? "-" : "";
  if (integer === "" && fraction === undefined) return sign;
  return `${sign}${prefix}${grouped(integer, layout)}${fraction === undefined ? "" : decimalSeparator + fraction}${suffix}`;
}
