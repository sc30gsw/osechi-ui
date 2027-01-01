import * as fc from "fast-check";
import { describe, expect, it } from "vite-plus/test";
import {
  nextChange,
  type RollingLayout,
  type RollingSlot,
  rollingSlots,
  shownText,
} from "#/src/rolling-number.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const plain: RollingLayout = {
  decimalScale: undefined,
  decimalSeparator: ".",
  fixedDecimalScale: false,
  prefix: "",
  suffix: "",
  thousandSeparator: "",
};

const numbers = fc.oneof(
  fc.integer({ min: -100_000, max: 100_000 }),
  fc.integer({ min: -100_000, max: 100_000 }).map((cents) => cents / 100),
);

const digitsOf = (slots: readonly RollingSlot[]) =>
  slots
    .filter(({ roll }) => roll !== undefined)
    .map(({ key, text, roll }) => ({ key, text, roll }));

describe("rollingSlots", () => {
  it("writes the new number, whatever the number before it", async (context) => {
    await assertProperty(
      context,
      fc.property(numbers, numbers, (from, to) => {
        const format = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
        const layout = { ...plain, decimalScale: 2, thousandSeparator: "," };
        const expected = format.format(to).replace(/^-0$/, "0");
        expect(shownText(rollingSlots({ from, to }, layout))).toBe(expected);
      }),
    );
  });

  it("keeps the sign of a negative number whose digits before and after the point are the same", () => {
    const text = (to: number) => shownText(rollingSlots({ from: 0, to }, plain));
    expect([-1.1, -12.12].map(text)).toEqual(["-1.1", "-12.12"]);
  });

  it("writes a number that JavaScript writes with an exponent in full", () => {
    const text = (to: number) => shownText(rollingSlots({ from: 0, to }, plain));
    expect([-1.5e-7, 2.5e21].map(text)).toEqual(["-0.00000015", "2500000000000000000000"]);
  });

  it("turns each digit from the one the old number had at its place to the one the new number has, within the two turns of the strip", async (context) => {
    await assertProperty(
      context,
      fc.property(numbers, numbers, (from, to) => {
        const before = new Map(
          digitsOf(rollingSlots({ from, to: from }, plain)).map(({ key, text }) => [key, text]),
        );
        for (const { key, text, roll } of digitsOf(rollingSlots({ from, to }, plain))) {
          if (roll === undefined) throw new Error("a digit with no roll");
          const [start, end] = [Number(text) - roll.from, Number(text) - roll.to];
          expect(String(start % 10), `${key} starts`).toBe(before.get(key) ?? text);
          expect(String(end % 10), `${key} ends`).toBe(text);
          expect(Math.abs(end - start), `${key} turns`).toBeLessThan(10);
          expect(Math.min(start, end), `${key} in the strip`).toBeGreaterThanOrEqual(0);
          expect(Math.max(start, end), `${key} in the strip`).toBeLessThan(20);
          if (start !== end) {
            expect(end > start, `${key} turns up`).toBe(Math.abs(to) >= Math.abs(from));
          }
        }
      }),
    );
  });

  it("gives each slot a key of its own that stays with its place", async (context) => {
    await assertProperty(
      context,
      fc.property(numbers, numbers, (from, to) => {
        const keys = rollingSlots({ from, to }, { ...plain, thousandSeparator: "," }).map(
          ({ key }) => key,
        );
        expect(new Set(keys).size).toBe(keys.length);
      }),
    );
  });
});

describe("nextChange", () => {
  it("starts with no change, keeps the last one for the same number, and starts the next from the last number", () => {
    const first = nextChange(undefined, 9);
    expect(first).toEqual({ from: 9, to: 9 });
    const second = nextChange(first, 10);
    expect(second).toEqual({ from: 9, to: 10 });
    expect(nextChange(second, 10)).toBe(second);
    expect(nextChange(second, 20)).toEqual({ from: 10, to: 20 });
  });
});
