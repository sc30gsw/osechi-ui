import { createHash } from "node:crypto";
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

const standardCodes = [
  "7725e4884dd72baa",
  "401c5a4bd217a231",
  "28a8dcc300afb240",
  "83a9e60e16f25259",
  "40c12826978f5ae9",
  "ef2d8ee3aa4c1aa4",
  "27d854ecd5419662",
  "7e720530f45ea1c6",
  "9aa40f7025e54b2c",
  "6bc159103b22d6d7",
  "71bcc487ea3fdfc8",
  "49d5055c7b4e686c",
  "96fc90819f7ff024",
  "67d823e199253bb6",
  "750b587ca6344225",
  "94b777ea8190c511",
  "3c2ae8cb99fb3e02",
  "de4d208d7d304e4a",
  "5bb5e20710d2ddd4",
  "5d776c6ead1ee076",
  "d91f9a4bcf757c6f",
  "cbd2cd2d27416aef",
  "28a45efbac08f28c",
  "f4c6a067a6da384f",
  "f497ad3bc0dff931",
  "2a3fbb0368ffa704",
  "bffa82bf7509439c",
  "1959954db2954b6e",
  "eeb7415c1f27fc5d",
  "905173c996cdd0ab",
  "538b1d3b14dbf697",
  "e26fda0618857ede",
  "9430a7b4ee86bbbb",
  "0402d0a525afd5a4",
  "c4bb0b506c090f43",
  "698d351f56c5e76f",
  "ccebe6ac64982ce2",
  "bc5d511716713141",
  "3d16037b0968ce4e",
  "475d31517cf42f9b",
] as const;

test.each(standardCodes.map((digest, index) => [index + 1, digest] as const))(
  "version %d is drawn as an encoder of its own draws it, at every level",
  (version, digest) => {
    const bytesOfHeader = version <= 9 ? 2 : 3;
    const codes = levels.map((errorCorrectionLevel) => {
      const length = dataCodewords(version as QRVersion, errorCorrectionLevel) - bytesOfHeader;
      return encodeQR("a".repeat(length), { errorCorrectionLevel });
    });
    expect(codes.map(({ size }) => size)).toEqual(levels.map(() => 17 + 4 * version));
    const modules = codes.map(({ matrix }) =>
      matrix.map((row) => row.map(Number).join("")).join("\n"),
    );
    expect(createHash("sha256").update(modules.join("\n\n")).digest("hex").slice(0, 16)).toBe(
      digest,
    );
  },
);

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
