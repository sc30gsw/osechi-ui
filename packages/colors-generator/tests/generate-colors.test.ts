import { expect, expectTypeOf, test } from "vite-plus/test";
import {
  generateColorFormats,
  generateColors,
  type GeneratedColors,
  generateColorsMap,
} from "#/src/index.ts";

const channels = /^oklch\((\S+) (\S+) (\S+?)(?: \/ (\S+))?\)$/;

function readAll(colors: GeneratedColors) {
  return colors.map((color) => {
    const [, l, c, h, alpha = 1] = channels.exec(color) ?? [];
    return { l: Number(l), c: Number(c), h: Number(h), alpha: Number(alpha) };
  });
}

test("generateColors makes ten shades from light to dark around the given colour", () => {
  const colors = generateColors("#e11d48");
  expect(colors).toEqual([
    "oklch(0.97 0.0146 17.58)",
    "oklch(0.906 0.0487 17.58)",
    "oklch(0.8419 0.087 17.58)",
    "oklch(0.7779 0.1221 17.58)",
    "oklch(0.7139 0.1554 17.58)",
    "oklch(0.6499 0.1887 17.58)",
    "oklch(0.5858 0.222 17.58)",
    "oklch(0.5239 0.1887 17.58)",
    "oklch(0.4619 0.1554 17.58)",
    "oklch(0.4 0.1221 17.58)",
  ]);
  expectTypeOf(colors).toEqualTypeOf<GeneratedColors>();
});

test("the shade of the given colour follows how light it is for its hue", () => {
  const baseOf = (color: string) => generateColorsMap(color).baseColorIndex;
  expect(
    ["white", "gold", "#22c55e", "#808080", "#e11d48", "#7c3aed", "blue", "#141414"].map(baseOf),
  ).toEqual([0, 3, 3, 5, 6, 7, 8, 9]);
});

test("baseShade puts the given colour on that shade, rounded and kept from 0 to 9", () => {
  const at = (baseShade: number) => {
    const { baseColorIndex, formats } = generateColorFormats("#22c55e", { baseShade });
    return [baseColorIndex, formats.hex[baseColorIndex]];
  };
  expect([0, 6, 9].map(at)).toEqual([
    [0, "#22c55e"],
    [6, "#22c55e"],
    [9, "#22c55e"],
  ]);
  expect([-3, 5.6, 40].map((shade) => at(shade)[0])).toEqual([0, 6, 9]);
  expect(at(Number.NaN)[0]).toBe(3);
});

test("the given colour comes back unchanged in each format", () => {
  for (const hex of ["#e11d48", "#0000ff", "#00ff00", "#ffff00", "#ffffff", "#000000", "#123456"]) {
    const { baseColorIndex, colors, formats } = generateColorFormats(hex);
    expect(formats.hex[baseColorIndex], hex).toBe(hex);
    const again = generateColorFormats(colors[baseColorIndex] ?? "", { baseShade: 6 });
    expect(again.formats.hex[6], hex).toBe(hex);
  }
});

test("lightest and darkest set the ends, and give way to a colour beyond them", () => {
  const ends = (color: string, options?: Parameters<typeof generateColors>[1]) => {
    const shades = readAll(generateColors(color, options));
    return [shades.at(0)?.l, shades.at(-1)?.l];
  };
  expect(ends("#e11d48", { lightest: 0.9, darkest: 0.2 })).toEqual([0.9, 0.2]);
  expect(ends("#e11d48", { baseShade: 6, lightest: 0.3, darkest: 0.9 })).toEqual([0.6458, 0.5558]);
});

test("lightestChroma and darkestChroma set how vivid the ends are, and a grey stays grey", () => {
  const vivid = readAll(generateColors("#8b6f74", { lightestChroma: 0, darkestChroma: 1 }));
  expect(vivid.at(0)?.c).toBe(0);
  expect(vivid.at(-1)?.c).toBe(vivid[generateColorsMap("#8b6f74").baseColorIndex]?.c);
  expect(readAll(generateColors("#808080")).map(({ c }) => c)).toEqual(Array(10).fill(0));
});

test("hueShift turns the hue around the given colour, which keeps its own", () => {
  const hues = readAll(generateColors("#e11d48", { baseShade: 3, hueShift: 90 })).map(({ h }) => h);
  expect(hues).toEqual([347.58, 357.58, 7.58, 17.58, 27.58, 37.58, 47.58, 57.58, 67.58, 77.58]);
});

test("each shade keeps the opacity of the given colour, in each format", () => {
  const { colors, formats } = generateColorFormats("rgb(225 29 72 / 0.4)");
  expect(readAll(colors).map(({ alpha }) => alpha)).toEqual(Array(10).fill(0.4));
  expect([formats.hex[6], formats.rgb[6], formats.hsl[6]]).toEqual([
    "#e11d4866",
    "rgba(225, 29, 72, 0.4)",
    "hsla(346.84, 77.17%, 49.8%, 0.4)",
  ]);
});

test("a colour outside sRGB is brought into it, and a channel of none counts as 0", () => {
  const [wide] = readAll(generateColors("oklch(0.7 0.35 150)", { baseShade: 0 }));
  expect(wide?.c).toBe(0.1927);
  expect(generateColors("oklch(0.6 none none)")).toEqual(generateColors("oklch(0.6 0 0)"));
  expect(generateColors("oklch(none 0.1 20)")).toEqual(generateColors("oklch(0 0.1 20)"));
});

test("a channel out of range is brought into it, and an opacity of none is 0", () => {
  const baseOf = (color: string) => {
    const { baseColorIndex, colors } = generateColorsMap(color);
    return colors[baseColorIndex];
  };
  expect(baseOf("rgb(300 300 300)")).toBe("oklch(1 0 0)");
  expect(baseOf("rgb(-20 0 0)")).toBe("oklch(0 0 0)");
  expect(baseOf("oklch(0.6 0.1 20 / none)")).toBe("oklch(0.6 0.1 20 / 0)");
  expect(baseOf("rgb(225 29 72 / none)")).toBe("oklch(0.5858 0.222 17.58 / 0)");
});

test("an option that is no finite number leaves its default", () => {
  const { NaN: none, POSITIVE_INFINITY: endless } = Number;
  expect(
    generateColors("#e11d48", {
      baseShade: none,
      lightest: none,
      darkest: endless,
      lightestChroma: endless,
      darkestChroma: none,
      hueShift: endless,
    }),
  ).toEqual(generateColors("#e11d48"));
});

test("baseColorIndex is typed as a shade, for the primaryShade of a theme", () => {
  const { baseColorIndex } = generateColorsMap("#e11d48");
  expectTypeOf(baseColorIndex).toEqualTypeOf<0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9>();
});

test("a text that is no colour, and a variable, are refused by name", () => {
  for (const text of [
    "",
    "brand",
    "var(--brand)",
    "#12",
    "oklch(0.6 1e400 20)",
    "rgb(1e400 0 0)",
  ]) {
    expect(() => generateColors(text)).toThrow(`"${text}" is no colour`);
  }
});
