import { expect, expectTypeOf, test } from "vite-plus/test";
import type { OsechiColor, OsechiTheme } from "#/src/index.ts";
import { brandShades as brand } from "#/spec/fixtures.ts";
import { gradientOf } from "#/src/color-functions.ts";
import { perScheme } from "#/src/color-table.ts";
import { library } from "#/tests/built-library.ts";

const {
  colorsTuple,
  darken,
  getContrastColor,
  getGradient,
  getPrimaryContrastColor,
  getPrimaryShade,
  getThemeColor,
  getVirtualColorContrast,
  isLightColor,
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

const opaqueBlack = { r: 0, g: 0, b: 0, a: 1 };

test.each([
  ["#1234", { r: 17, g: 34, b: 51, a: 68 / 255 }],
  ["12345678", { r: 18, g: 52, b: 86, a: 120 / 255 }],
  ["#abcdef", { r: 171, g: 205, b: 239, a: 1 }],
  ["#1234567", opaqueBlack],
  ["rgb(10%, 20, 300, 50%)", { r: 25.5, g: 20, b: 255, a: 0.5 }],
  ["rgba( -5 1.5 .5 / .5 )", { r: 0, g: 1.5, b: 0.5, a: 0.5 }],
  ["RGB(1,2,3)", { r: 1, g: 2, b: 3, a: 1 }],
  ["rgb(1 2)", opaqueBlack],
  ["hsl(30deg 80% 40%)", { r: 184, g: 102, b: 20, a: 1 }],
  ["hsl(90 80% 40%)", { r: 102, g: 184, b: 20, a: 1 }],
  ["hsl(150 80% 40%)", { r: 20, g: 184, b: 102, a: 1 }],
  ["hsl(210 80% 40%)", { r: 20, g: 102, b: 184, a: 1 }],
  ["hsl(270 80% 40%)", { r: 102, g: 20, b: 184, a: 1 }],
  ["hsl(-30.5, 80.5%, 40.5%, 0.25)", { r: 186, g: 20, b: 105, a: 0.25 }],
  ["HSLA(  390deg , 150% , 40% , 50% )", { r: 204, g: 102, b: 0, a: 0.5 }],
  ["hsl( 30 80% 40% / 25% )", { r: 184, g: 102, b: 20, a: 0.25 }],
  ["hsl(30 80% 40%,.5)", opaqueBlack],
  [" hsl(30 80% 70%) ", { r: 240, g: 179, b: 117, a: 1 }],
])("toRgba reads %j as %j", (color, channels) => {
  expect(toRgba(color)).toStrictEqual(channels);
});

test.each([
  ["#fff", 1],
  ["#808080", 0.215_86],
  ["#0a0b0c", 0.003_304],
  [" oklch( 50% 0 20)", 0.125],
  ["OKLCH(.2 0 0)", 0.008],
  ["oklch(150% 0 0)", 1],
  ["oklch(none 0 0)", 0],
])("the luminance of %j is %d", (color, expected) => {
  expect(luminance(color)).toBeCloseTo(expected, 5);
});

test.each([
  ["#fff", 1, false],
  ["#808080", 0.2, true],
  ["#808080", 0.25, false],
  [" var(--x)", -1, false],
  ["-var(--x)", -1, true],
])("isLightColor of %j above %d is %j", (color, threshold, light) => {
  expect(isLightColor(color, threshold)).toBe(light);
});

test.each<[color: unknown, opacity: unknown, written: string]>([
  [" #123 ", 0.5, "rgba(17, 34, 51, 0.5)"],
  ["#123", "0.5", "rgba(17, 34, 51, 0.5)"],
  ["#123", 1, "rgba(17, 34, 51, 1)"],
  ["#123", 0, "rgba(17, 34, 51, 0)"],
  ["#123", 1.1, "rgba(0, 0, 0, 1)"],
  ["#123", -0.1, "rgba(0, 0, 0, 1)"],
  ["#123", " ", "rgba(0, 0, 0, 1)"],
  ["#123", null, "rgba(0, 0, 0, 1)"],
  [5, 0.5, "rgba(0, 0, 0, 1)"],
  [" var(--x) ", 0.25, "color-mix(in srgb, var(--x), transparent 75%)"],
  ["-var(--x)", 0.5, "rgba(0, 0, 0, 0.5)"],
  ["-oklch(1 2 3)", 0.5, "rgba(0, 0, 0, 0.5)"],
  ["oklch(0.5 0.1 20/* / */ / 0.2)", 0.5, "oklch(0.5 0.1 20/* / */ / 0.5)"],
  ["oklch(0.5 /* a\n) */ 0.1 20)", 0.5, "oklch(0.5 /* a\n) */ 0.1 20 / 0.5)"],
  ["oklch(from hsl(1 2% 3% / 4) l c h)", 0.5, "oklch(from hsl(1 2% 3% / 4) l c h / 0.5)"],
])("rgba of %j at %j is %j", (color, opacity, written) => {
  expect(rgba(color as string, opacity as number)).toBe(written);
});

test.each<[mix: typeof darken, color: string, amount: unknown, written: string]>([
  [darken, " #6496c880 ", 0.5, `rgba(50, 75, 100, ${128 / 255})`],
  [darken, "#6496c8", "0.5", "rgba(50, 75, 100, 1)"],
  [darken, "#6496c8", Number.NaN, "rgba(100, 150, 200, 1)"],
  [darken, "#6496c8", -9, "rgba(255, 255, 255, 1)"],
  [darken, " var(--x)", 2, "color-mix(in srgb, var(--x), black 100%)"],
  [darken, "var(--x)", -1, "color-mix(in srgb, var(--x), black 0%)"],
  [lighten, "#6496c8", 0.5, "rgba(178, 203, 228, 1)"],
  [lighten, "#6496c8", 9, "rgba(255, 255, 255, 1)"],
  [lighten, "var(--x)", 0.25, "color-mix(in srgb, var(--x), white 25%)"],
])("%o of %j by %o is %j", (mix, color, amount, written) => {
  expect(mix(color, amount as number)).toBe(written);
});

const shadesOfGray = [
  "#000",
  "#111",
  "#222",
  "#333",
  "#444",
  "#555",
  "#666",
  "#777",
  "#eee",
  "#fff",
];
const gray = { colors: { brand: shadesOfGray } } as unknown as OsechiTheme;
const twoShades = { primaryShade: { light: 2, dark: 8 } } as const;

type Scheme = "light" | "dark";
type Parsed = ReturnType<typeof parseThemeColor>;

const inkByScheme = {
  primaryShade: { light: 2, dark: 3 },
  colors: {
    ink: virtualColor({ name: "ink", light: "monochrome", dark: "blue" }),
    night: virtualColor({ name: "night", light: "blue", dark: "monochrome" }),
  },
};

test.each<[color: string, theme: unknown, scheme: Scheme, parsed: Partial<Parsed>]>([
  ["red", {}, "light", { value: "var(--osechi-color-red-6)", isThemeColor: true, isLight: false }],
  [
    "#fff",
    {},
    "light",
    {
      color: "#fff",
      value: "#fff",
      isThemeColor: false,
      isLight: true,
      variable: undefined,
      shade: undefined,
    },
  ],
  ["white", { white: "#eee" }, "light", { value: "#eee", variable: "--osechi-color-white" }],
  ["black", {}, "light", { color: "black", value: "#000", variable: "--osechi-color-black" }],
  ["dimmed", {}, "light", { color: "dimmed", variable: "--osechi-color-muted" }],
  ["dimmed", {}, "light", { value: "var(--osechi-color-muted)", isThemeColor: false }],
  ["bright", { black: "#111" }, "light", { color: "bright", value: "#111" }],
  ["bright", {}, "dark", { value: "#fff", variable: "--osechi-color-white" }],
  ["brand", gray, "light", { value: "#666", shade: undefined }],
  ["brand", { ...gray, ...twoShades }, "dark", { value: "#eee", isLight: true }],
  ["brand", { ...gray, ...twoShades }, "light", { variable: "--osechi-color-brand-2" }],
  ["brand.3", gray, "light", { color: "brand", value: "#333", shade: 3 }],
  ["brand.contrast", gray, "light", { value: "var(--osechi-color-brand-contrast)" }],
  ["brand.contrast", gray, "light", { shade: "contrast" }],
  ["nope", { ...gray, primaryColor: "brand" }, "light", { color: "brand", value: "#666" }],
  ["nope", {}, "light", { color: "primary" }],
  ["#808080", { luminanceThreshold: 0.5 }, "light", { isLight: false }],
  ["#808080", { luminanceThreshold: Number.NaN }, "light", { isLight: true }],
  ["#808080", { luminanceThreshold: "0.5" }, "light", { isLight: true }],
  ["ink", inkByScheme, "light", { variable: "--osechi-color-ink-6" }],
  ["ink", inkByScheme, "dark", { variable: "--osechi-color-ink-3" }],
  ["night", inkByScheme, "light", { variable: "--osechi-color-night-2" }],
  ["night", inkByScheme, "dark", { variable: "--osechi-color-night-6" }],
])(
  "parseThemeColor reads %j in %o and the %s scheme as %o",
  (color, theme, colorScheme, parsed) => {
    expect(parseThemeColor({ color, theme: theme as OsechiTheme, colorScheme })).toMatchObject(
      parsed,
    );
  },
);

test("parseThemeColor takes the light shade when no scheme is given, and refuses a colour that is no string", () => {
  const theme = { ...gray, ...twoShades };
  expect(parseThemeColor({ color: "brand", theme }).value).toBe("#222");
  expect(() => parseThemeColor({ color: 5, theme: {} })).toThrow("not a number");
});

test.each<[color: string, theme: unknown, autoContrast: boolean | null | undefined, text: string]>([
  ["#808080", { luminanceThreshold: 0.5 }, undefined, whiteText],
  ["#fff", { autoContrast: false }, undefined, whiteText],
  ["#fff", { autoContrast: false }, true, blackText],
  ["#fff", {}, false, whiteText],
  ["#fff", {}, null, blackText],
  ["#000", { luminanceThreshold: 0 }, undefined, whiteText],
  ["white", {}, undefined, blackText],
  ["white", { white: "#000" }, undefined, whiteText],
  ["dimmed", {}, undefined, textOn("var(--osechi-color-muted)")],
  ["brand", gray, undefined, "var(--osechi-color-brand-contrast)"],
  ["brand.9", gray, undefined, blackText],
  ["brand.0", gray, undefined, whiteText],
  ["brand.3", { colors: { brand: colorsTuple("FFF ") } }, undefined, textOn("FFF ")],
  ["blue.3", {}, undefined, textOn("var(--osechi-color-blue-3)")],
])("the text on %j in %j with autoContrast %j is %s", (color, theme, autoContrast, text) => {
  const given = autoContrast === undefined ? {} : { autoContrast };
  expect(getContrastColor({ color, theme: theme as OsechiTheme, ...given })).toBe(text);
});

test("the text on a virtual colour is the contrast token of the palette of the scheme", () => {
  const virtual = { light: "red", dark: "blue" };
  const off = { autoContrast: false };
  expect(getVirtualColorContrast(virtual, off, "light")).toBe("var(--osechi-color-red-contrast)");
  expect(getVirtualColorContrast(virtual, off, "dark")).toBe("var(--osechi-color-blue-contrast)");
});

const layered = {
  colors: {
    pale: colorsTuple("#eeeeee"),
    deep: colorsTuple("#111111"),
    pair: virtualColor({ name: "pair", light: "pale" as "red", dark: "deep" as "red" }),
    top: virtualColor({ name: "top", light: "pair" as "red", dark: "pair" as "red" }),
  },
} as OsechiTheme;

test.each(["pair", "top"])("the text on a shade of the virtual colour %s", (name) => {
  const on = (colorScheme?: "light" | "dark" | "auto") =>
    getContrastColor({ color: `${name}.3`, theme: layered, colorScheme });
  expect(on("light"), "light").toBe(blackText);
  expect(on("dark"), "dark").toBe(whiteText);
  expect(on(), "no scheme").toBe(perScheme(blackText, whiteText));
  expect(on("auto"), "auto").toBe(perScheme(blackText, whiteText));
  expect(
    getContrastColor({ color: `${name}.3`, theme: layered, autoContrast: false }),
    "autoContrast off",
  ).toBe(whiteText);
});

test("the text on a virtual colour over the primary is that of the palette behind the primary in the scheme", () => {
  const theme = { ...layered, primaryColor: "pair" } as unknown as OsechiTheme;
  const over = { light: "primary", dark: "primary" };
  expect(getVirtualColorContrast(over, theme, "dark")).toBe("var(--osechi-color-deep-contrast)");
  expect(getVirtualColorContrast(over, theme, "dark", 3)).toBe(whiteText);
  expect(getVirtualColorContrast(over, theme, "light", 3)).toBe(blackText);
});

test("the text on a shade of two library palettes that virtual colours put in each other's place is that of the library's own", () => {
  const swapped = {
    colors: {
      blue: virtualColor({ name: "blue", light: "red", dark: "red" }),
      red: virtualColor({ name: "red", light: "blue", dark: "blue" }),
    },
  } as OsechiTheme;
  expect(getContrastColor({ color: "blue.3", theme: swapped })).toBe(
    getContrastColor({ color: "blue.3", theme: {} }),
  );
});

test("a shade after the palette's name is read where no shade is given", () => {
  const over = { light: "pale.3", dark: "deep.3" };
  expect(getVirtualColorContrast(over, layered, "light")).toBe(blackText);
  expect(getVirtualColorContrast(over, layered, "dark")).toBe(whiteText);
});

test("a colour that is no palette keeps its text whatever the shade", () => {
  expect(getVirtualColorContrast({ light: "#ffffff", dark: "#000000" }, {}, "light", 3)).toBe(
    blackText,
  );
});

test("the text on a virtual colour over another is that of the palette at the end, and of the shade given", () => {
  const over = { light: "red", dark: "top" };
  expect(getVirtualColorContrast(over, layered, "dark")).toBe("var(--osechi-color-deep-contrast)");
  expect(getVirtualColorContrast(over, layered, "dark", 3)).toBe(whiteText);
  expect(getVirtualColorContrast({ light: "top", dark: "red" }, layered, "light", 0)).toBe(
    blackText,
  );
});

test("the text on the primary colour is the contrast token of its palette", () => {
  expect(getPrimaryContrastColor({ primaryColor: "red" }, "light")).toBe(
    "var(--osechi-color-red-contrast)",
  );
});

test("getPrimaryShade gives the shade of the scheme, and 6 when the theme gives none", () => {
  expect(getPrimaryShade(twoShades, "dark")).toBe(8);
  expect(getPrimaryShade(twoShades, "auto")).toBe(2);
  expect(getPrimaryShade({}, "dark")).toBe(6);
});

test.each<[color: string | null, theme: OsechiTheme, written: string]>([
  ["#123", {}, "#123"],
  ["dimmed", {}, "var(--osechi-color-muted)"],
  ["blue.4", twoShades, "var(--osechi-color-blue-4)"],
  [null, { primaryColor: "red" }, "var(--osechi-color-red-6)"],
  [
    "blue",
    twoShades,
    "var(--osechic-in-dark,var(--osechi-color-blue-2)) var(--osechic-in-light,var(--osechi-color-blue-8))",
  ],
])("getThemeColor writes %j in %j as %j", (color, theme, written) => {
  expect(getThemeColor(color, theme)).toBe(written);
});

test("colorsTuple repeats one colour for each shade and gives a list as it is", () => {
  expect(colorsTuple("red")).toStrictEqual(Array.from({ length: 10 }, () => "red"));
  expect(colorsTuple(["a", "b"])).toStrictEqual(["a", "b"]);
});

test("getGradient takes each stop from the gradient, then the theme, then the library", () => {
  expect(getGradient(undefined, {})).toBe("linear-gradient(45deg, #228be6 0%, #15aabf 100%)");
  const theme = { defaultGradient: { from: "blue", to: "red", deg: 10 } } as const;
  expect(getGradient({ from: "nope", to: "dimmed", deg: Number.NaN } as never, theme)).toBe(
    "linear-gradient(10deg, var(--osechi-color-blue-6) 0%, var(--osechi-color-muted) 100%)",
  );
});

test("gradientOf gives a property for each stop that names a colour or an angle, and none for the others", () => {
  expect(gradientOf({ from: "blue", to: "nope", deg: 10 }, {})).toStrictEqual({
    "--osechic-gradient-from": "var(--osechi-color-blue-6)",
    "--osechic-gradient-deg": "10deg",
  });
  expect(gradientOf({ to: "#fff" }, {})).toStrictEqual({ "--osechic-gradient-to": "#fff" });
  expect(gradientOf("blue", {})).toStrictEqual({});
});
