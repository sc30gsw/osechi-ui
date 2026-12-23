import { expect, expectTypeOf, test } from "vite-plus/test";
import type { OsechiColor, OsechiTheme } from "#/src/index.ts";
import { brandShades as brand } from "#/spec/fixtures.ts";
import { library } from "#/tests/built-library.ts";

const {
  colorsTuple,
  darken,
  getContrastColor,
  getThemeColor,
  isLightColor,
  luminance,
  parseThemeColor,
  rgba,
  toRgba,
} = library;

declare module "#/src/color-table.ts" {
  interface OsechiPalettes {
    brand: true;
  }
}

const whiteText = "var(--osechi-color-white,#fff)";
const blackText = "var(--osechi-color-black,#000)";

function textOn(colour: string): string {
  const channel = `clamp(0, (var(--osechi-luminance-threshold, ${Math.sqrt(1.05 * 0.05) - 0.05}) - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1000000, 1)`;
  return `color(from ${colour} srgb-linear ${channel} ${channel} ${channel} / 1)`;
}

test(
  "toRgba reads a percentage alpha in an hsla() with commas",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(toRgba("hsla(0, 100%, 50%, 50.5%)")).toStrictEqual({ r: 255, g: 0, b: 0, a: 0.505 });
  },
);

test(
  "toRgba reads a zero alpha in four digits, and decimals written with and without their zero",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(toRgba("#f000")).toStrictEqual({ r: 255, g: 0, b: 0, a: 0 });
    expect(toRgba("hsl(30.5, 100%, 50%)")).toStrictEqual({ r: 255, g: 130, b: 0, a: 1 });
    expect(toRgba("hsla(0, 0%, 50.5%, .25)")).toStrictEqual({ r: 129, g: 129, b: 129, a: 0.25 });
    expect(toRgba("hsl(.5, 100%, 50%)")).toStrictEqual({ r: 255, g: 2, b: 0, a: 1 });
  },
);

test(
  "getThemeColor gives a theme palette's shade, white and black as their tokens",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    expect(getThemeColor("brand.3", { colors: { brand } })).toBe("var(--osechi-color-brand-3)");
    expect(getThemeColor("white", { white: "#fafafa" })).toBe(whiteText);
    expect(getThemeColor("black", {})).toBe(blackText);
  },
);

test(
  "getContrastColor reads a hex shade only with its #, as the browser does, so a shade the browser refuses takes the CSS rule, not a text of its own",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const bare = { colors: { brand: colorsTuple("fa8072") } };
    expect(getContrastColor({ color: "brand.6", theme: bare })).toBe(textOn("fa8072"));
    const hashed = { colors: { brand: colorsTuple("#fa8072") } };
    expect(getContrastColor({ color: "brand.6", theme: hashed })).toBe(blackText);
  },
);

test(
  "a palette that augments OsechiPalettes is a colour and a primary colour",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    expectTypeOf<"brand.3">().toExtend<OsechiColor>();
    expectTypeOf<{ primaryColor: "brand" }>().toExtend<OsechiTheme>();
    expectTypeOf<"brnad">().not.toExtend<OsechiColor>();
  },
);

test(
  "getContrastColor, parseThemeColor and isLightColor measure a colour against the crossover the CSS text rule uses, so #006dfb, a hair under it, is dark",
  { tags: ["rule:theme-colour-keys", "rule:colour-functions-reference"] },
  () => {
    expect(luminance("#006dfb")).toBeGreaterThan(0.179);
    expect(luminance("#006dfb")).toBeLessThan(Math.sqrt(1.05 * 0.05) - 0.05);
    expect(isLightColor("#006dfb")).toBe(false);
    expect(parseThemeColor({ color: "#006dfb", theme: {} }).isLight).toBe(false);
    expect(getContrastColor({ color: "#006dfb", theme: {} })).toBe(whiteText);
  },
);

test(
  "colorsTuple takes a colour or a list given as a value typed as either",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    const given = (value: string | readonly string[]) => colorsTuple(value);
    expectTypeOf(given).returns.toEqualTypeOf<readonly string[]>();
  },
);

test(
  "the theme colour functions read a theme's colors again after the same record gains or changes an entry",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const colors: Record<string, readonly string[]> = { brand };
    const theme = { colors } as OsechiTheme;
    expect(getThemeColor("ocean.3", theme)).toBe(getThemeColor(undefined, theme));
    colors.ocean = brand;
    expect(getThemeColor("ocean.3", theme)).toBe("var(--osechi-color-ocean-3)");
    colors.ocean = [...brand].reverse();
    expect(parseThemeColor({ color: "ocean.0", theme }).value).toBe(brand[9]);
  },
);

test(
  "rgba, darken and isLightColor read the name of an oklch() and a var() in any case, as the browser does",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(rgba("OKLCH(0.5 0.1 20)", 0.3)).toBe("OKLCH(0.5 0.1 20 / 0.3)");
    expect(darken("VAR(--x)", 0.2)).toBe("color-mix(in srgb, VAR(--x), black 20%)");
    expect(isLightColor("VAR(--x)")).toBe(false);
  },
);

test(
  "rgba writes the alpha of a relative oklch() colour and of one whose channels or alpha hold a var() or none",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(rgba("oklch(var(--l) 0.1 20)", 0.5)).toBe("oklch(var(--l) 0.1 20 / 0.5)");
    expect(rgba("oklch(from var(--x) l c h / alpha)", 0.5)).toBe(
      "oklch(from var(--x) l c h / 0.5)",
    );
    expect(rgba("oklch(0.5 0.1 20 / var(--a))", 0.5)).toBe("oklch(0.5 0.1 20 / 0.5)");
    expect(rgba("oklch(0.5 0.1 20 / none)", 0.5)).toBe("oklch(0.5 0.1 20 / 0.5)");
    expect(rgba("oklch(0.5 0.1 20 / calc(var(--a) * (1 - 0.2)))", 0.5)).toBe(
      "oklch(0.5 0.1 20 / 0.5)",
    );
  },
);
