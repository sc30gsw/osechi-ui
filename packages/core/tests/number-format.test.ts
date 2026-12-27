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
  fraction: digits(8),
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

test("a decimalScale keeps the number within half a step of the one given, at every length", async (context) => {
  await assertProperty(
    context,
    fc.property(decimal, fc.integer({ min: 0, max: 6 }), fc.boolean(), (given, scale, fixed) => {
      const text = textOf(given);
      const shown = formatNumber(text, { ...plain, decimalScale: scale, fixedDecimalScale: fixed });
      const [, fraction = ""] = shown.split(".");
      const length = fixed ? scale : Math.min(scale, given.fraction.length);
      expect(fraction).toHaveLength(length);
      const scaled = (value: string) => {
        const [whole = "", part = ""] = value.replace("-", "").split(".");
        return BigInt(whole + part.padEnd(8, "0"));
      };
      const difference = scaled(shown) - scaled(text);
      const twice = 2n * (difference < 0n ? -difference : difference);
      expect(twice <= 10n ** BigInt(8 - scale)).toBe(true);
    }),
  );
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
