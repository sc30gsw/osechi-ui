import { isGiven } from "#/src/is-given.ts";

/** @public */
export type FormatBytesOptions = {
  /** What `value` counts. */
  unit?: "byte" | "bit";
  /** `decimal` divides by 1000 and writes `kB`, `MB` and `GB`. `binary` divides by 1024 and writes `KiB`, `MiB` and `GiB`. */
  unitSystem?: "decimal" | "binary";
  /** `short` writes `1.45 kB`, `long` writes `1.45 kilobytes` and `narrow` writes the shortest form of the language, `1.45kB` in English. */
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
  { power: 0, decimal: "", binary: "", symbol: "" },
  { power: 1, decimal: "kilo", binary: "kibi", symbol: "Ki" },
  { power: 2, decimal: "mega", binary: "mebi", symbol: "Mi" },
  { power: 3, decimal: "giga", binary: "gibi", symbol: "Gi" },
  { power: 4, decimal: "tera", binary: "tebi", symbol: "Ti" },
  { power: 5, decimal: "peta", binary: "pebi", symbol: "Pi" },
] as const;

const largestPower = { byte: 5, bit: 4 } as const satisfies Record<Unit, number>;

const symbols = { byte: "B", bit: "bit" } as const satisfies Record<Unit, string>;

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
  const step =
    steps.findLast(
      ({ power }) => power <= largestPower[unit] && Math.abs(value) >= base ** power,
    ) ?? steps[0];
  const scaled = value / base ** step.power;
  const format = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: `${step.decimal}${unit}`,
    unitDisplay,
    maximumFractionDigits,
  });
  if (unitSystem === "decimal") return format.format(scaled);
  const counted = () =>
    new Intl.PluralRules("en", { maximumFractionDigits }).select(scaled) === "one" ? "" : "s";
  const label =
    unitDisplay === "long" ? `${step.binary}${unit}${counted()}` : `${step.symbol}${symbols[unit]}`;
  return format
    .formatToParts(scaled)
    .map((part) => (part.type === "unit" ? label : part.value))
    .join("");
}
