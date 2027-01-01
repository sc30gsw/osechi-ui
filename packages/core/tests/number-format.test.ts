import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { formatNumber, type NumberLayout } from "#/src/number-format.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const plain: NumberLayout = {
  allowNegative: true,
  decimalScale: undefined,
  decimalSeparator: ".",
  fixedDecimalScale: false,
  prefix: "",
  suffix: "",
  thousandsGroupStyle: "thousand",
  thousandSeparator: "",
};

type Given = {
  readonly negative: boolean;
  readonly first: string;
  readonly integer: string;
  readonly fraction: string;
};

const digitFrom = (min: number) => fc.integer({ min, max: 9 }).map(String);

const digits = (maxLength: number) => fc.string({ unit: digitFrom(0), maxLength });

const decimal: fc.Arbitrary<Given> = fc.record({
  negative: fc.boolean(),
  first: digitFrom(1),
  integer: digits(24),
  fraction: digits(24),
});

const textOf = ({ negative, first, integer, fraction }: Given) =>
  `${negative ? "-" : ""}${first}${integer}${fraction === "" ? "" : `.${fraction}`}`;

const groupSizes = { thousand: [3, 3], lakh: [3, 2], wan: [4, 4], none: [Infinity, Infinity] };

test("grouping puts the separator between groups of the style's sizes and changes no digit", async (context) => {
  await assertProperty(
    context,
    fc.property(decimal, fc.constantFrom("thousand", "lakh", "wan", "none"), (given, style) => {
      const layout = { ...plain, thousandSeparator: ",", thousandsGroupStyle: style } as const;
      const text = textOf(given);
      const shown = formatNumber(text, layout);
      expect(shown.replaceAll(",", "")).toBe(text);
      const [, whole = ""] = /^-?([\d,]+)/.exec(shown) ?? [];
      const [last, ...rest] = whole.split(",").reverse();
      const [size, next] = groupSizes[style] as [number, number];
      if (rest.length === 0) expect(last?.length).toBeLessThanOrEqual(size);
      else expect(last).toHaveLength(size);
      const [leading = "", ...full] = rest.reverse();
      expect(full.every((group) => group.length === next)).toBe(true);
      expect(leading.length).toBeLessThanOrEqual(next);
    }),
  );
});

test("a decimalScale rounds a half away from zero, and keeps every digit it does not round", async (context) => {
  await assertProperty(
    context,
    fc.property(decimal, fc.integer({ min: 0, max: 22 }), fc.boolean(), (given, scale, fixed) => {
      const shown = formatNumber(textOf(given), {
        ...plain,
        decimalScale: scale,
        fixedDecimalScale: fixed,
      });
      const [, fraction = ""] = shown.split(".");
      expect(fraction).toHaveLength(fixed ? scale : Math.min(scale, given.fraction.length));
      const scaled = (value: string) => {
        const [whole = "", part = ""] = value.replace("-", "").split(".");
        return BigInt(whole + part.padEnd(24, "0"));
      };
      const step = 10n ** BigInt(24 - scale);
      expect(scaled(shown)).toBe(((scaled(textOf(given)) + step / 2n) / step) * step);
    }),
  );
});

test.each([
  {
    value: "1234.5",
    layout: { suffix: " m2", decimalSeparator: ",", thousandSeparator: "." },
    shown: "1.234,5 m2",
  },
  { value: "$ 99.999", layout: { prefix: "$ ", decimalScale: 2 }, shown: "$ 100.00" },
  { value: 1.015, layout: { decimalScale: 2 }, shown: "1.02" },
  { value: 5.5, layout: { decimalScale: -1 }, shown: "6" },
  { value: 1.5, layout: { decimalSeparator: "" }, shown: "15" },
  { value: "5.", layout: { decimalScale: 0 }, shown: "5" },
  { value: "-1-2-3", layout: {}, shown: "123" },
  {
    value: 1234.5,
    layout: { thousandSeparator: ",", decimalSeparator: "," },
    shown: "1234,5",
  },
  { value: "0.5e1", layout: {}, shown: "5" },
  { value: "0.0125e2", layout: {}, shown: "1.25" },
  { value: "0.05e-1", layout: {}, shown: "0.005" },
  { value: 12.345, layout: { decimalScale: 1.5 }, shown: "12.3" },
  { value: 1.5, layout: { decimalScale: Infinity, fixedDecimalScale: true }, shown: "1.5" },
  { value: "N.A.", layout: { prefix: "$", decimalScale: 2, fixedDecimalScale: true }, shown: "" },
  { value: 1234567, layout: { thousandSeparator: "$&" }, shown: "1$&234$&567" },
  { value: "$1.2.3", layout: { prefix: "$" }, shown: "$1.23" },
  { value: ".5e-1", layout: {}, shown: "0.05" },
  { value: ".55", layout: { decimalScale: 1 }, shown: "0.6" },
  { value: "00001234", layout: { thousandSeparator: "," }, shown: "00001,234" },
  { value: "-2x 5", layout: { prefix: "2x " }, shown: "-2x 5" },
  { value: "$-5", layout: { prefix: "$" }, shown: "-$5" },
  { value: "-$-5", layout: { prefix: "$-" }, shown: "-$-5" },
  { value: -5, layout: { prefix: "-$" }, shown: "-$5" },
  { value: "5 m2", layout: { suffix: " m2" }, shown: "5 m2" },
])("$value with $layout is written $shown", ({ value, layout, shown }) => {
  expect(formatNumber(value, { ...plain, ...layout })).toBe(shown);
});

test("a number is written with every digit JavaScript gives it, and never with an exponent", async (context) => {
  await assertProperty(
    context,
    fc.property(fc.double({ noNaN: true, noDefaultInfinity: true }), (value) => {
      const shown = formatNumber(value, plain);
      expect(shown).toMatch(/^-?\d+(\.\d+)?$/);
      expect(Number(shown)).toBe(value === 0 ? 0 : value);
    }),
  );
});

test("what it writes with a prefix, a suffix and groups reads back as the same number", async (context) => {
  const layout: NumberLayout = { ...plain, prefix: "$ ", suffix: " net", thousandSeparator: "," };
  await assertProperty(
    context,
    fc.property(decimal, (given) => {
      const shown = formatNumber(textOf(given), layout);
      expect(formatNumber(shown, layout)).toBe(shown);
    }),
  );
});
