import { expect, test } from "vite-plus/test";
import { paletteToken } from "#/src/color-table.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import {
  hasShadesPerScheme,
  isMonochromeIn,
  isVirtualColor,
  primaryPaletteOf,
  themePalettesOf,
  virtualColor,
} from "#/src/theme-palettes.ts";

const ten = (colour: string) => Array.from({ length: 10 }, () => colour);

const colorsOf = (colors: unknown) => ({ colors }) as unknown as OsechiTheme;

const palettesOf = (colors: unknown) => [...themePalettesOf(colorsOf(colors)).keys()];

const virtual = (name: string, light: string, dark: string) =>
  virtualColor({ name, light, dark } as Parameters<typeof virtualColor>[0]);

test("a virtual colour holds its name, its two palettes and ten shades that point at its own tokens", () => {
  const made = virtual("brand", "red", "blue");
  expect(made).toMatchObject({
    "osechi-virtual-color": true,
    name: "brand",
    light: "red",
    dark: "blue",
  });
  expect([...made]).toEqual(
    Array.from({ length: 10 }, (_, shade) => `var(${paletteToken("brand", `${shade}` as "0")})`),
  );
  expect(isVirtualColor(made)).toBe(true);
});

test.each([[null], ["red"], [undefined], [ten("#111")]])("%j is no virtual colour", (value) => {
  expect(isVirtualColor(value)).toBe(false);
});

test.each([
  ["brand", true],
  ["Brand-2_x", true],
  ["blue", true],
  ["2brand", false],
  ["my brand", false],
  ["primary", false],
  ["shade", false],
  ["salmon", false],
])("a theme can name a palette %j: %j", (name, isTaken) => {
  expect(palettesOf({ [name]: ten("#111") })).toEqual(isTaken ? [name] : []);
});

test.each([
  ["ten colours", ten("#111"), true],
  ["more than ten", [...ten("#111"), "#222"], true],
  ["nine", ten("#111").slice(1), false],
  ["ten colours and one that cannot be written", [...ten("#111"), "a;b"], false],
  [
    "ten colours and one that is its own token",
    [...ten("#111"), "var(--osechi-color-brand-3)"],
    false,
  ],
  ["a token of a longer name", ten("var(--osechi-color-brand-3-x)"), true],
  ["one colour", "#111", false],
])("a palette of %s is taken: %j", (_, given, isTaken) => {
  expect(palettesOf({ brand: given })).toEqual(isTaken ? ["brand"] : []);
});

test.each([
  ["of two palettes of the library", virtual("brand", "red", "blue"), true],
  ["of a palette of the theme", virtual("brand", "red", "own"), true],
  ["of another name", virtual("other", "red", "blue"), false],
  ["of itself", virtual("brand", "brand", "blue"), false],
  ["of a palette that is not there", virtual("brand", "red", "nope"), false],
  ["of a palette the theme gives wrongly", virtual("brand", "red", "short"), false],
  ["of a palette whose name is refused", virtual("brand", "red", "salmon"), false],
])("a virtual colour %s is taken: %j", (_, given, isTaken) => {
  const colors = { own: ten("#111"), short: ["#111"], salmon: ten("#111"), brand: given };
  expect(palettesOf(colors)).toEqual(isTaken ? ["own", "brand"] : ["own"]);
});

test("a virtual colour is read with the palette it shows in each scheme, and a list of colours with its shades", () => {
  const colors = { brand: virtual("brand", "red", "blue"), own: ten("#111") };
  expect(Object.fromEntries(themePalettesOf(colorsOf(colors)))).toEqual({
    brand: { kind: "virtual", light: "red", dark: "blue", through: ["red", "blue"] },
    own: { kind: "shades", shades: colors.own },
  });
});

test("a virtual colour over the primary colour is monochrome where the primary is, and a primary that leads back to itself is not", () => {
  const colors = { leading: virtual("leading", "primary", "red") };
  const ways = (primaryColor: string, name: string) =>
    (["light", "dark"] as const).map((scheme) =>
      isMonochromeIn(scheme, name, { ...colorsOf(colors), primaryColor } as OsechiTheme),
    );
  expect(ways("monochrome", "leading")).toEqual([true, false]);
  expect(ways("red", "leading")).toEqual([false, false]);
  expect(ways("leading", "leading")).toEqual([false, false]);
  expect(ways("leading", "primary")).toEqual([false, false]);
});

test("a virtual colour over others takes, in each scheme, the palette at the end, and tells every name on the way", () => {
  const colors = {
    top: virtual("top", "middle", "own"),
    middle: virtual("middle", "red", "deep"),
    deep: virtual("deep", "nope", "teal"),
    good: virtual("good", "pair", "pair"),
    pair: virtual("pair", "grape", "own"),
    own: ten("#111"),
  };
  const palettes = Object.fromEntries(themePalettesOf(colorsOf(colors)));
  expect(Object.keys(palettes)).toEqual(["good", "pair", "own"]);
  expect(palettes["good"]).toEqual({
    kind: "virtual",
    light: "grape",
    dark: "own",
    through: ["pair", "grape", "own"],
  });
});

test.each([
  ["two that name each other", { a: virtual("a", "b", "red"), b: virtual("b", "a", "red") }, []],
  [
    "a ring in the dark scheme alone",
    { a: virtual("a", "red", "b"), b: virtual("b", "red", "a") },
    [],
  ],
  [
    "one that leads to a library palette it replaces",
    { blue: virtual("blue", "a", "red"), a: virtual("a", "blue", "red") },
    [],
  ],
  [
    "two library palettes in each other's place",
    { blue: virtual("blue", "red", "red"), red: virtual("red", "blue", "blue") },
    [],
  ],
  [
    "a ring of three library palettes, and one over it",
    {
      blue: virtual("blue", "red", "red"),
      red: virtual("red", "teal", "teal"),
      teal: virtual("teal", "blue", "blue"),
      over: virtual("over", "blue", "teal"),
    },
    ["over"],
  ],
  [
    "one over a library palette that the theme gives wrongly",
    { a: virtual("a", "blue", "red"), blue: virtual("blue", "red", "nope") },
    ["a"],
  ],
])("of virtual colours that lead round, %s, only the sound ones are taken", (_, given, taken) => {
  expect(palettesOf(given)).toEqual(taken);
});

test("two virtual colours that name each other in different schemes each take the palette at the end of each scheme", () => {
  const colors = { a: virtual("a", "b", "red"), b: virtual("b", "blue", "a") };
  const palettes = Object.fromEntries(themePalettesOf(colorsOf(colors)));
  expect(palettes["a"]).toMatchObject({ light: "blue", dark: "red" });
  expect(palettes["b"]).toMatchObject({ light: "blue", dark: "red" });
});

test.each([
  ["top", []],
  ["blue", ["top", "pair"]],
])(
  "with the primary colour %s, of two virtual colours that lead to the primary, %j are taken",
  (primaryColor, taken) => {
    const colors = { top: virtual("top", "pair", "pair"), pair: virtual("pair", "primary", "red") };
    const theme = { ...colorsOf(colors), primaryColor } as OsechiTheme;
    expect([...themePalettesOf(theme).keys()]).toEqual(taken);
  },
);

test.each([[undefined], ["nope"]])(
  "with the primary colour %j, which leaves the primary blue, a blue over the primary is refused",
  (primaryColor) => {
    const theme = { ...colorsOf({ blue: virtual("blue", "primary", "red") }), primaryColor };
    expect([...themePalettesOf(theme as OsechiTheme).keys()]).toEqual([]);
  },
);

test("a virtual colour over the primary is monochrome where the blue that the primary is left as is", () => {
  const theme = colorsOf({
    blue: virtual("blue", "monochrome", "red"),
    over: virtual("over", "primary", "primary"),
  });
  expect(isMonochromeIn("light", "over", theme)).toBe(true);
  expect(isMonochromeIn("dark", "over", theme)).toBe(false);
});

test("a virtual colour over the library's monochrome, through another, is monochrome in that scheme", () => {
  const theme = colorsOf({
    top: virtual("top", "pair", "pair"),
    pair: virtual("pair", "monochrome", "red"),
  });
  expect(isMonochromeIn("light", "top", theme)).toBe(true);
  expect(isMonochromeIn("dark", "top", theme)).toBe(false);
});

test("a virtual colour over a virtual primary has the shades of the palette behind the primary", () => {
  const colors = {
    brand: ten("#111"),
    main: virtual("main", "red", "brand"),
    over: virtual("over", "primary", "primary"),
  };
  const theme = { ...colorsOf(colors), primaryColor: "main" } as unknown as OsechiTheme;
  expect(hasShadesPerScheme(theme, "over")).toBe(false);
});

test("a theme whose colors is no record has no palette", () => {
  expect(palettesOf(undefined)).toEqual([]);
  expect(palettesOf([ten("#111")])).toEqual([]);
});

test("the primary palette is a palette by name, but not the primary name itself", () => {
  const isAny = () => true;
  expect(primaryPaletteOf("red", isAny)).toBe("red");
  expect(primaryPaletteOf("red", () => false)).toBeUndefined();
  expect(primaryPaletteOf("primary", isAny)).toBeUndefined();
  expect(primaryPaletteOf(5, isAny)).toBeUndefined();
});

test.each([
  ["red", true],
  ["primary", false],
  ["brand", false],
  ["ofTheLibrary", true],
  ["darkBrand", false],
  ["lightBrand", false],
  ["bothBrand", false],
])("the shades of %s change with the scheme: %j", (name, changes) => {
  const theme = {
    ...colorsOf({
      brand: ten("#111"),
      ofTheLibrary: virtual("ofTheLibrary", "red", "blue"),
      darkBrand: virtual("darkBrand", "red", "brand"),
      lightBrand: virtual("lightBrand", "brand", "red"),
      bothBrand: virtual("bothBrand", "brand", "brand"),
    }),
    primaryColor: "brand",
  } as OsechiTheme;
  expect(hasShadesPerScheme(theme, name)).toBe(changes);
});
