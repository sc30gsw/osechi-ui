import { expect, expectTypeOf, test } from "vite-plus/test";
import type { OsechiColor, OsechiTheme } from "#/src/index.ts";
import { brandShades as brand } from "#/spec/fixtures.ts";
import { library } from "#/tests/built-library.ts";

const {
  alpha,
  colorsTuple,
  darken,
  getContrastColor,
  getGradient,
  getPrimaryContrastColor,
  getPrimaryShade,
  getThemeColor,
  getVirtualColorContrast,
  isLightColor,
  isVirtualColor,
  lighten,
  luminance,
  parseThemeColor,
  rgba,
  toRgba,
  virtualColor,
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
  "toRgba reads a percentage alpha in rgb, rgba and hsla alike",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    for (const percentage of ["50%", "50.5%", "0%"]) {
      const expected = { r: 255, g: 0, b: 0, a: Number.parseFloat(percentage) / 100 };
      expect(toRgba(`rgba(255, 0, 0, ${percentage})`)).toStrictEqual(expected);
      expect(toRgba(`rgb(255 0 0 / ${percentage})`)).toStrictEqual(expected);
      expect(toRgba(`hsla(0, 100%, 50%, ${percentage})`)).toStrictEqual(expected);
    }
  },
);

test(
  "toRgba reads four-digit hex colours with and without the hash, and hue decimals",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(toRgba("#f000")).toStrictEqual({ r: 255, g: 0, b: 0, a: 0 });
    expect(toRgba("#0f0f")).toStrictEqual({ r: 0, g: 255, b: 0, a: 1 });
    expect(toRgba("#1A28")).toStrictEqual({ r: 17, g: 170, b: 34, a: 136 / 255 });
    expect(toRgba("hsl(30.5, 100%, 50%)")).toStrictEqual({ r: 255, g: 130, b: 0, a: 1 });
    expect(toRgba("hsla(0, 0%, 50.5%, .25)")).toStrictEqual({ r: 129, g: 129, b: 129, a: 0.25 });
    expect(toRgba("hsl(.5, 100%, 50%)")).toStrictEqual({ r: 255, g: 2, b: 0, a: 1 });
    expect(toRgba("hsl(480, 100%, 50%)")).toStrictEqual({ r: 0, g: 255, b: 0, a: 1 });
  },
);

test(
  "rgba keeps the channels of a colour with an alpha of its own and alpha is rgba",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(rgba("96f2d7", 0.945)).toBe("rgba(150, 242, 215, 0.945)");
    expect(rgba("fff", 1)).toBe("rgba(255, 255, 255, 1)");
    expect(rgba("rgb(1, 23, 124)", 0.3)).toBe("rgba(1, 23, 124, 0.3)");
    expect(alpha).toBe(rgba);
  },
);

test("darken, lighten and rgba trim a var() colour before they mix it", () => {
  expect(darken(" var(--x)", 0.2)).toBe(darken("var(--x)", 0.2));
  expect(lighten(" var(--x)", 0.2)).toBe(lighten("var(--x)", 0.2));
  expect(rgba(" var(--x)", 0.5)).toBe(rgba("var(--x)", 0.5));
  expect(rgba(" oklch(96.27% 0.0217 238.66)", 0.74)).toBe(
    rgba("oklch(96.27% 0.0217 238.66)", 0.74),
  );
  expect(darken("var(--x)", 0.2)).toBe("color-mix(in srgb, var(--x), black 20%)");
  expect(toRgba("red")).toStrictEqual({ r: 0, g: 0, b: 0, a: 1 });
});

test(
  "darken and lighten give the reference's channels at 10 and 50 per cent",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(darken("rgb(245, 159, 0)", 0.1)).toBe("rgba(221, 143, 0, 1)");
    expect(darken("#12B886", 0.5)).toBe("rgba(9, 92, 67, 1)");
    expect(darken("hsl(210, 50.5%, 40%)", 0.1)).toBe("rgba(45, 92, 139, 1)");
    expect(lighten("rgb(46, 149, 11)", 0.5)).toBe("rgba(151, 202, 133, 1)");
    expect(lighten("#228BE6", 0.5)).toBe("rgba(145, 197, 243, 1)");
  },
);

test(
  "luminance and isLightColor read every colour syntax alike",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(luminance("#0ff").toFixed(2)).toBe("0.79");
    expect(luminance("#f0f").toFixed(2)).toBe("0.28");
    expect(luminance("#fff00000").toFixed(2)).toBe("0.84");
    expect(luminance("rgb(255, 255, 0)").toFixed(2)).toBe("0.93");
    expect(luminance("oklch(0% 100 0 0)").toFixed(2)).toBe("0.00");
    expect(isLightColor("#fff")).toBe(true);
    expect(isLightColor("#fff", 1)).toBe(false);
  },
);

test(
  "colorsTuple and getPrimaryShade answer for every scheme",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(colorsTuple("red")).toHaveLength(10);
    expect(getPrimaryShade({ primaryShade: { light: 2, dark: 9 } }, "auto")).toBe(2);
    expect(getPrimaryShade({ primaryShade: 10 as never }, "dark")).toBe(6);
  },
);

test(
  "toRgba and luminance read what the reference leaves as black or as zero",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(library.toRgba("hsl(120 100% 50% / 50%)")).toStrictEqual({ r: 0, g: 255, b: 0, a: 0.5 });
    expect(library.toRgba("rgb")).toStrictEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(library.toRgba("rgb(-255 0 0)")).toStrictEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(library.luminance("oklch(0.9702 0 0)")).toBe(library.luminance("oklch(97.02% 0 0)"));
    expect(library.isLightColor("oklch(0.9702 0 0)")).toBe(true);
  },
);

test(
  "getThemeColor gives a palette's token at the theme's primary shade per scheme, a shade's token, the white and black tokens, and any other colour as it is",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    expect(getThemeColor("blue", {})).toBe("var(--osechi-color-blue-6)");
    expect(getThemeColor("blue.5", {})).toBe("var(--osechi-color-blue-5)");
    expect(getThemeColor(undefined, {})).toBe("var(--osechi-color-primary-6)");
    expect(getThemeColor("", { primaryColor: "red" })).toBe("var(--osechi-color-red-6)");
    expect(getThemeColor("red", { primaryShade: { light: 4, dark: 8 } })).toBe(
      "var(--osechic-in-dark,var(--osechi-color-red-4)) var(--osechic-in-light,var(--osechi-color-red-8))",
    );
    expect(getThemeColor("brand.3", { colors: { brand } })).toBe("var(--osechi-color-brand-3)");
    expect(getThemeColor("white", { white: "#fafafa" })).toBe(whiteText);
    expect(getThemeColor("black", {})).toBe(blackText);
    expect(getThemeColor("#fefefe", {})).toBe("#fefefe");
  },
);

test(
  "parseThemeColor reads a theme palette's shade as the theme gives it, a library palette's as its token, white and black as the theme gives them, and throws for a colour that is no string",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    expect(parseThemeColor({ color: "blue.5", theme: {} })).toStrictEqual({
      color: "blue",
      value: "var(--osechi-color-blue-5)",
      shade: 5,
      variable: "--osechi-color-blue-5",
      isThemeColor: true,
      isLight: false,
    });
    const theme = { colors: { brand }, primaryShade: { light: 6, dark: 3 } } as const;
    expect(parseThemeColor({ color: "brand", theme, colorScheme: "dark" })).toStrictEqual({
      color: "brand",
      value: "#808000",
      shade: undefined,
      variable: "--osechi-color-brand-3",
      isThemeColor: true,
      isLight: true,
    });
    expect(parseThemeColor({ color: "brand.6", theme }).isLight).toBe(true);
    expect(
      parseThemeColor({ color: "brand.6", theme: { ...theme, luminanceThreshold: 0.5 } }).isLight,
    ).toBe(false);
    expect(parseThemeColor({ color: "white", theme: { white: "#fafafa" } })).toStrictEqual({
      color: "white",
      value: "#fafafa",
      shade: undefined,
      variable: "--osechi-color-white",
      isThemeColor: false,
      isLight: true,
    });
    expect(parseThemeColor({ color: "black", theme: {} }).value).toBe("#000");
    expect(parseThemeColor({ color: "#123456", theme: {} })).toStrictEqual({
      color: "#123456",
      value: "#123456",
      shade: undefined,
      variable: undefined,
      isThemeColor: false,
      isLight: false,
    });
    expect(() => parseThemeColor({ color: 1, theme: {} })).toThrow(TypeError);
  },
);

test(
  "getContrastColor gives a palette without a shade its contrast token under any primaryShade, a shade in a token the CSS that picks black or white for it, the black or white token for a colour it reads, and the white token with autoContrast off here or in the theme",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    expect(getContrastColor({ color: "blue", theme: {} })).toBe(
      "var(--osechi-color-blue-contrast)",
    );
    expect(getContrastColor({ color: "blue.5", theme: {} })).toBe(
      textOn("var(--osechi-color-blue-5)"),
    );
    expect(getContrastColor({ color: "blue", theme: { primaryShade: 4 } })).toBe(
      "var(--osechi-color-blue-contrast)",
    );
    expect(getContrastColor({ color: "blue", theme: {}, autoContrast: false })).toBe(whiteText);
    expect(getContrastColor({ color: "blue", theme: { autoContrast: false } })).toBe(whiteText);
    expect(
      getContrastColor({ color: "blue", theme: { autoContrast: false }, autoContrast: true }),
    ).toBe("var(--osechi-color-blue-contrast)");
    expect(getContrastColor({ color: "#fefefe", theme: {} })).toBe(blackText);
    expect(getContrastColor({ color: "#123456", theme: {} })).toBe(whiteText);
    expect(
      getContrastColor({ color: "brand", theme: { colors: { brand }, primaryShade: 9 } }),
    ).toBe("var(--osechi-color-brand-contrast)");
    expect(getContrastColor({ color: "brand.6", theme: { colors: { brand } } })).toBe(blackText);
    expect(getContrastColor({ color: "brand.9", theme: { colors: { brand } } })).toBe(whiteText);
    expect(
      getContrastColor({ color: "brand.6", theme: { colors: { brand }, luminanceThreshold: 0.5 } }),
    ).toBe(whiteText);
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
  "getPrimaryContrastColor gives the text on the theme's primary colour, and getVirtualColorContrast the text on the palette a virtual colour takes in the scheme",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    expect(getPrimaryContrastColor({}, "light")).toBe("var(--osechi-color-primary-contrast)");
    expect(getPrimaryContrastColor({ primaryColor: "red", primaryShade: 4 }, "dark")).toBe(
      "var(--osechi-color-red-contrast)",
    );
    expect(getPrimaryContrastColor({ colors: { brand }, primaryColor: "brand" }, "light")).toBe(
      "var(--osechi-color-brand-contrast)",
    );
    const value = { light: "yellow", dark: "violet" } as const;
    expect(getVirtualColorContrast(value, {}, "light")).toBe("var(--osechi-color-yellow-contrast)");
    expect(getVirtualColorContrast(value, { autoContrast: false }, "dark")).toBe(
      "var(--osechi-color-violet-contrast)",
    );
  },
);

test(
  "getGradient lays the given gradient over the theme's default over the library's, with its colours as getThemeColor gives them",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    expect(getGradient(undefined, {})).toBe("linear-gradient(45deg, #228be6 0%, #15aabf 100%)");
    expect(getGradient({ from: "#FEFEFE", to: "#CDCDCD", deg: 0 }, {})).toBe(
      "linear-gradient(0deg, #FEFEFE 0%, #CDCDCD 100%)",
    );
    expect(getGradient({ from: "blue", to: "red.3" }, {})).toBe(
      "linear-gradient(45deg, var(--osechi-color-blue-6) 0%, var(--osechi-color-red-3) 100%)",
    );
    expect(
      getGradient(
        { to: "#000" },
        { colors: { brand }, defaultGradient: { from: "brand", deg: 90 } },
      ),
    ).toBe("linear-gradient(90deg, var(--osechi-color-brand-6) 0%, #000 100%)");
    const theme = { primaryShade: 4 } as const;
    expect(getGradient({ from: "blue", to: "dimmed" }, theme)).toBe(
      "linear-gradient(45deg, var(--osechi-color-blue-4) 0%, var(--osechi-color-muted) 100%)",
    );
  },
);

test(
  "virtualColor gives ten shades that point at its own tokens and carries its name and two palettes, which isVirtualColor knows",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const value = virtualColor({ name: "accent", light: "blue", dark: "grape" });
    expect([...value]).toStrictEqual(
      Array.from({ length: 10 }, (_, shade) => `var(--osechi-color-accent-${shade})`),
    );
    expect([value.name, value.light, value.dark]).toStrictEqual(["accent", "blue", "grape"]);
    expect(isVirtualColor(value)).toBe(true);
    expect(isVirtualColor([...value])).toBe(false);
    expect(isVirtualColor(brand)).toBe(false);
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
  "the theme colour functions read a colour as a component does: a palette's contrast shade, and text that names no colour as the theme's primary colour",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    expect(getThemeColor("blue.contrast", {})).toBe("var(--osechi-color-blue-contrast)");
    expect(getContrastColor({ color: "blue.contrast", theme: {} })).toBe(
      textOn("var(--osechi-color-blue-contrast)"),
    );
    for (const theme of [
      {},
      { primaryColor: "red" },
      { colors: { brand }, primaryColor: "brand" },
    ] as const) {
      for (const unread of ["bleu", "blue.10", "ocean.3", "red;"]) {
        expect(getThemeColor(unread, theme), unread).toBe(getThemeColor(undefined, theme));
        expect(getContrastColor({ color: unread, theme }), unread).toBe(
          getContrastColor({ color: undefined, theme }),
        );
      }
    }
  },
);

test(
  "colorsTuple takes a colour or a list given as a value typed as either",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    const given = (value: string | readonly string[]) => colorsTuple(value);
    expectTypeOf(given).returns.toEqualTypeOf<readonly string[]>();
    expect(given("red")).toStrictEqual(colorsTuple("red"));
    expect(given(["red", "blue"])).toStrictEqual(["red", "blue"]);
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
  "the colour functions read a function's name in any case, as the browser does",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(toRgba("RGB(255, 0, 0)")).toStrictEqual(toRgba("rgb(255, 0, 0)"));
    expect(toRgba("HSLA(30.5, 100%, 50%, 0.5)")).toStrictEqual(
      toRgba("hsla(30.5, 100%, 50%, 0.5)"),
    );
    expect(rgba("OKLCH(0.5 0.1 20)", 0.3)).toBe("OKLCH(0.5 0.1 20 / 0.3)");
    expect(luminance("OKLCH(0.5 0.1 20)")).toBe(0.5);
    expect(darken("VAR(--x)", 0.2)).toBe("color-mix(in srgb, VAR(--x), black 20%)");
    expect(isLightColor("VAR(--x)")).toBe(false);
  },
);

test(
  "rgba writes the alpha of an oklch() colour at its end, whatever functions the colour holds",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(rgba("oklch(var(--l) 0.1 20)", 0.5)).toBe("oklch(var(--l) 0.1 20 / 0.5)");
    expect(rgba("oklch(calc(1 / 2) 0.1 20)", 0.5)).toBe("oklch(calc(1 / 2) 0.1 20 / 0.5)");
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

test(
  "the theme colour functions read dimmed as the muted token and bright as the black of the light scheme and the white of the dark one",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const theme = { white: "#fafafa", black: "#111111" };
    expect(getThemeColor("dimmed", theme)).toBe("var(--osechi-color-muted)");
    expect(getThemeColor("bright", theme)).toBe(
      `var(--osechic-in-dark,${blackText}) var(--osechic-in-light,${whiteText})`,
    );
    const read = { shade: undefined, isThemeColor: false };
    expect(parseThemeColor({ color: "dimmed", theme })).toStrictEqual({
      ...read,
      color: "dimmed",
      value: "var(--osechi-color-muted)",
      variable: "--osechi-color-muted",
      isLight: false,
    });
    expect(parseThemeColor({ color: "bright", theme })).toStrictEqual({
      ...read,
      color: "bright",
      value: "#111111",
      variable: "--osechi-color-black",
      isLight: false,
    });
    expect(parseThemeColor({ color: "bright", theme, colorScheme: "dark" })).toStrictEqual({
      ...read,
      color: "bright",
      value: "#fafafa",
      variable: "--osechi-color-white",
      isLight: true,
    });
  },
);

test(
  "rgba, darken and lighten given an amount that is no number or is out of range write a colour a browser reads",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(rgba("#ffffff", Number.NaN)).toBe("rgba(0, 0, 0, 1)");
    expect(rgba("var(--x)", Number.NaN)).toBe("rgba(0, 0, 0, 1)");
    expect(darken("#ffffff", Number.NaN)).toBe("rgba(255, 255, 255, 1)");
    expect(darken("#ffffff", 2)).toBe("rgba(0, 0, 0, 1)");
    expect(darken("#404040", -1)).toBe("rgba(128, 128, 128, 1)");
    expect(lighten("#000000", 2)).toBe("rgba(255, 255, 255, 1)");
    expect(darken("var(--x)", 2)).toBe("color-mix(in srgb, var(--x), black 100%)");
    expect(lighten("var(--x)", Number.NaN)).toBe("color-mix(in srgb, var(--x), white 0%)");
  },
);
