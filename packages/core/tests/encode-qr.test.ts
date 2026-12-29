import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { encodeQR } from "#/src/encode-qr.ts";
import { qrPathOf, quietZoneOf } from "#/src/qr-path.ts";
import { dataCodewords, type QRVersion } from "#/src/qr-versions.ts";
import { readQR } from "#/tests/qr-reader.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const levels = ["L", "M", "Q", "H"] as const;

const digits = "0123456789";
const capitals = `${digits}ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:`;

const textOf = (characters: string, maxLength: number) =>
  fc.string({ unit: fc.constantFrom(...Array.from(characters)), minLength: 1, maxLength });

const value = fc.oneof(
  textOf(digits, 400),
  textOf(capitals, 300),
  fc.string({ unit: "grapheme", maxLength: 120 }),
);

test("a code reads back as its value at the level asked for, with no codeword wrong", async (context) => {
  await assertProperty(
    context,
    fc.property(value, fc.constantFrom(...levels), (text, errorCorrectionLevel) => {
      expect(readQR(encodeQR(text, { errorCorrectionLevel }))).toEqual({
        level: errorCorrectionLevel,
        undamaged: true,
        value: text,
      });
    }),
    { numRuns: 60, examples: levels.map((level): [string, typeof level] => ["", level]) },
  );
});

test.each([
  ["L", 7089, 4296, 2953],
  ["M", 5596, 3391, 2331],
  ["Q", 3993, 2420, 1663],
  ["H", 3057, 1852, 1273],
] as const)(
  "at level %s the longest value is %d digits, %d capitals or %d bytes",
  (errorCorrectionLevel, numeric, alphanumeric, bytes) => {
    for (const [character, longest] of [
      ["7", numeric],
      ["A", alphanumeric],
      ["a", bytes],
    ] as const) {
      const longestValue = character.repeat(longest);
      const code = encodeQR(longestValue, { errorCorrectionLevel });
      expect(code.size).toBe(177);
      expect(readQR(code).value).toBe(longestValue);
      expect(() => encodeQR(`${longestValue}${character}`, { errorCorrectionLevel })).toThrow(
        RangeError,
      );
    }
  },
);

test.each([
  [1, [19, 16, 13, 9]],
  [7, [156, 124, 88, 66]],
  [40, [2956, 2334, 1666, 1276]],
] as const)("version %d holds the data the standard gives it", (version, wanted) => {
  expect(levels.map((level) => dataCodewords(version satisfies QRVersion, level))).toEqual(wanted);
});

test("a half of a surrogate pair is read as a replacement character", () => {
  expect(encodeQR("hi \uD83D")).toEqual(encodeQR("hi \uFFFD"));
});

test("a path draws each run of dark modules once, after the quiet zone", () => {
  const dark = Uint8Array.from([1, 1, 0, 0, 0, 0, 1, 0, 1]);
  expect(qrPathOf({ side: 3, dark }, 2)).toBe("M2,2h2v1h-2zM2,4h1v1h-1zM4,4h1v1h-1z");
});

test.each([
  [undefined, 4],
  [Number.NaN, 4],
  [Number.POSITIVE_INFINITY, 4],
  [-3, 0],
  [2.7, 2],
])("margin %s leaves %d modules empty", (margin, modules) => {
  expect(quietZoneOf(margin)).toBe(modules);
});
