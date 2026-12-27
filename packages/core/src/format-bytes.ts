import { isGiven } from "#/src/is-given.ts";

/** @public */
export type FormatBytesOptions = {
  /** What `value` counts. */
  unit?: "byte" | "bit";
  /** `decimal` divides by 1000 and writes `kB`, `MB` and `GB`. `binary` divides by 1024 and writes `KiB`, `MiB` and `GiB`. */
  unitSystem?: "decimal" | "binary";
  /** `short` writes `1.45 kB`, `long` writes `1.45 kilobytes` and `narrow` writes `1.45kB`. */
  unitDisplay?: "short" | "long" | "narrow";
  /** The language of the number, such as `de-DE`. The machine's own without it, which can differ between the server and the browser. A `binary` unit is written in English in every language. */
  locale?: string;
  /** The most digits after the decimal point. */
  maximumFractionDigits?: number;
};

type Unit = NonNullable<FormatBytesOptions["unit"]>;

export const formatBytesDefaults = {
  unit: "byte",
  unitSystem: "decimal",
  unitDisplay: "short",
  maximumFractionDigits: 2,
} as const satisfies FormatBytesOptions;

const steps = [
  { decimal: "", binary: "", symbol: "" },
  { decimal: "kilo", binary: "kibi", symbol: "Ki" },
  { decimal: "mega", binary: "mebi", symbol: "Mi" },
  { decimal: "giga", binary: "gibi", symbol: "Gi" },
  { decimal: "tera", binary: "tebi", symbol: "Ti" },
  { decimal: "peta", binary: "pebi", symbol: "Pi" },
] as const;

const largestStep = { byte: 5, bit: 4 } as const satisfies Record<Unit, number>;

const symbols = { byte: "B", bit: "bit" } as const satisfies Record<Unit, string>;

function stepOf(value: number, base: number, unit: Unit): number {
  const size = Math.abs(value);
  return size < 1 ? 0 : Math.min(Math.floor(Math.log(size) / Math.log(base)), largestStep[unit]);
}

const givenOf = (options: FormatBytesOptions): FormatBytesOptions =>
  Object.fromEntries(Object.entries(options).filter(([, option]) => isGiven(option)));

/**
 * Writes a number of bytes or bits as text, such as `1.45 kB`. A number that is not finite gives an empty text.
 *
 * @public
 */
export function formatBytes(value: number, options: FormatBytesOptions = {}): string {
  if (!Number.isFinite(value)) return "";
  const { unit, unitSystem, unitDisplay, locale, maximumFractionDigits } = {
    ...formatBytesDefaults,
    ...givenOf(options),
  };
  const base = unitSystem === "binary" ? 1024 : 1000;
  const power = stepOf(value, base, unit);
  const step = steps[power] ?? steps[0];
  const scaled = value / base ** power;
  const format = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: `${step.decimal}${unit}`,
    unitDisplay,
    maximumFractionDigits,
  });
  if (unitSystem === "decimal") return format.format(scaled);
  const plural = new Intl.PluralRules("en", { maximumFractionDigits }).select(scaled) !== "one";
  const label =
    unitDisplay === "long"
      ? `${step.binary}${unit}${plural ? "s" : ""}`
      : `${step.symbol}${symbols[unit]}`;
  return format
    .formatToParts(scaled)
    .map((part) => (part.type === "unit" ? label : part.value))
    .join("");
}
