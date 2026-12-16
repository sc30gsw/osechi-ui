import { expect } from "vite-plus/test";
import { computed, fixture } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";

const reference = {
  props: ["colorSchemeManager", "cssVariablesResolver", "defaultColorScheme", "env"],
  parts: [],
  variables: [],
  exports: [
    "alpha",
    "colorsTuple",
    "darken",
    "getPrimaryShade",
    "isLightColor",
    "lighten",
    "luminance",
    "rgba",
    "toRgba",
    "getThemeColor",
    "parseThemeColor",
    "getContrastColor",
    "getPrimaryContrastColor",
    "getVirtualColorContrast",
    "getGradient",
    "virtualColor",
    "isVirtualColor",
  ],
} as const satisfies Reference;

const brandShades = [
  "#fff5f5",
  "#ffe3e3",
  "#ffc9c9",
  "#808000",
  "#ff8787",
  "#ff6b6b",
  "#fa8072",
  "#f03e3e",
  "#e03131",
  "#c92a2a",
];

function painted(
  container: HTMLElement,
  value: unknown,
  scheme = "light",
  property = "background-color",
): string {
  const probe = document.createElement("div");
  probe.setAttribute("data-osechi-color-scheme", scheme);
  probe.style.setProperty(property, String(value));
  container.append(probe);
  const read = getComputedStyle(probe).getPropertyValue(property);
  probe.remove();
  return read;
}

const defaultStops = / 0%| 100%/g;

function backgroundOf(element: HTMLElement): string {
  return getComputedStyle(element).backgroundColor;
}

function textOf(element: HTMLElement): string {
  return getComputedStyle(element).color;
}

function pending(name: string) {
  return { until: "step 14", fails: `${name}: expected 'undefined' to be 'function'` } as const;
}

function colorFunction(
  exports: Readonly<Record<string, unknown>>,
  name: string,
): (...given: unknown[]) => unknown {
  const found: unknown = Reflect.get(exports, name);
  expect(typeof found, name).toBe("function");
  return (...given) => Reflect.apply(Object(found), undefined, given);
}

export const osechiProviderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      says: "the provider writes its scheme on its root element as data-osechi-color-scheme",
      about: "prop defaultColorScheme",
      fixture: {
        ...fixture("Box", {}, "Content"),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ container }) => {
        const root = container.closest("[data-osechi-color-scheme]");
        expect(root?.getAttribute("data-osechi-color-scheme"), "data-osechi-color-scheme").toBe(
          "dark",
        );
      },
      status: "holds",
      decision: "Q176",
    },
    {
      says: "localStorageColorSchemeManager takes the reference's shape: get(default) and unsubscribe",
      about: "prop colorSchemeManager",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const create = exports.localStorageColorSchemeManager;
        expect(typeof create, "localStorageColorSchemeManager").toBe("function");
        const manager: unknown = Reflect.apply(Object(create), undefined, [{ key: "osechi-spec" }]);
        expect(typeof Reflect.get(Object(manager), "unsubscribe"), "unsubscribe").toBe("function");
        const get: unknown = Reflect.get(Object(manager), "get");
        expect(Reflect.apply(Object(get), manager, ["dark"]), "get(default)").toBe("dark");
      },
      status: "holds",
      decision: "Q176",
    },
    {
      says: "cssVariablesResolver variables reach a component below the provider in both schemes",
      about: "prop cssVariablesResolver",
      fixture: {
        ...fixture("Box", {}, "Content"),
        provider: {
          props: { cssVariablesResolver: () => ({ variables: { "--spec-resolved": "7px" } }) },
        },
      },
      assert: ({ root }) => {
        expect(computed(root, "--spec-resolved"), "--spec-resolved").toBe("7px");
      },
      status: "holds",
    },
    {
      says: "cssVariablesResolver light and dark give the value of the nearest scheme, light in the light scheme",
      about: "prop cssVariablesResolver",
      fixture: {
        ...fixture("Box", {}, "Content"),
        provider: {
          props: {
            defaultColorScheme: "light",
            cssVariablesResolver: () => ({
              light: { "--spec-scheme": "1px" },
              dark: { "--spec-scheme": "2px" },
            }),
          },
        },
      },
      assert: ({ root }) => {
        expect(computed(root, "--spec-scheme"), "--spec-scheme in light").toBe("1px");
      },
      status: "holds",
    },
    {
      says: "cssVariablesResolver light and dark give the value of the nearest scheme, dark in the dark scheme",
      about: "prop cssVariablesResolver",
      fixture: {
        ...fixture("Box", {}, "Content"),
        provider: {
          props: {
            defaultColorScheme: "dark",
            cssVariablesResolver: () => ({
              light: { "--spec-scheme": "1px" },
              dark: { "--spec-scheme": "2px" },
            }),
          },
        },
      },
      assert: ({ root }) => {
        expect(computed(root, "--spec-scheme"), "--spec-scheme in dark").toBe("2px");
      },
      status: "holds",
    },
    {
      says: "toRgba reads hex colours of 3, 4, 6 and 8 digits and an unknown string as opaque black",
      about: "export toRgba",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const toRgba = colorFunction(exports, "toRgba");
        expect(toRgba("#F03E3E"), "#F03E3E").toStrictEqual({ r: 240, g: 62, b: 62, a: 1 });
        expect(toRgba("#f00"), "#f00").toStrictEqual({ r: 255, g: 0, b: 0, a: 1 });
        expect(toRgba("#F03E3E84"), "#F03E3E84").toStrictEqual({
          r: 240,
          g: 62,
          b: 62,
          a: 0.5176470588235295,
        });
        expect(toRgba("1a28"), "1a28").toStrictEqual({ r: 17, g: 170, b: 34, a: 136 / 255 });
        expect(toRgba("#12345"), "#12345").toStrictEqual({ r: 0, g: 0, b: 0, a: 1 });
      },
      status: "holds",
    },
    {
      says: "toRgba reads rgb() and rgba() with commas, spaces, a slash and percentages",
      about: "export toRgba",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const toRgba = colorFunction(exports, "toRgba");
        expect(toRgba("rgb(240, 62, 62, 0.8)"), "commas").toStrictEqual({
          r: 240,
          g: 62,
          b: 62,
          a: 0.8,
        });
        expect(toRgba("rgb(240 62 62 / 0.8)"), "slash").toStrictEqual({
          r: 240,
          g: 62,
          b: 62,
          a: 0.8,
        });
        expect(toRgba("rgba(112 72 232/.2)"), "tight slash").toStrictEqual({
          r: 112,
          g: 72,
          b: 232,
          a: 0.2,
        });
        expect(toRgba("rgba( 214 , 51 , 108 )"), "padded").toStrictEqual({
          r: 214,
          g: 51,
          b: 108,
          a: 1,
        });
        expect(toRgba("rgb(100% 0% 50% / 50%)"), "percentages").toStrictEqual({
          r: 255,
          g: 0,
          b: 127.5,
          a: 0.5,
        });
        expect(toRgba("rgb(0\t \n255  0 \t/ \n100%)"), "mixed whitespace").toStrictEqual({
          r: 0,
          g: 255,
          b: 0,
          a: 1,
        });
      },
      status: "holds",
    },
    {
      says: "toRgba reads hsl() and hsla() with a hue turned into one turn, decimals and a zero alpha",
      about: "export toRgba",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const toRgba = colorFunction(exports, "toRgba");
        expect(toRgba("hsla(300, 50%, 25%, 0.75)"), "hsla").toStrictEqual({
          r: 96,
          g: 32,
          b: 96,
          a: 0.75,
        });
        expect(toRgba("hsl(-240, 100%, 50%)"), "negative hue").toStrictEqual({
          r: 0,
          g: 255,
          b: 0,
          a: 1,
        });
        expect(toRgba("hsl(720, 100%, 50%)"), "two turns").toStrictEqual({
          r: 255,
          g: 0,
          b: 0,
          a: 1,
        });
        expect(toRgba("hsl(210, 50.5%, 40%)"), "decimal").toStrictEqual({
          r: 50,
          g: 102,
          b: 154,
          a: 1,
        });
        expect(toRgba("hsla(120, 100%, 50%, 0)"), "zero alpha").toStrictEqual({
          r: 0,
          g: 255,
          b: 0,
          a: 0,
        });
        expect(toRgba("hsla(120, 100%, 50% \t, )"), "empty alpha").toStrictEqual({
          r: 0,
          g: 0,
          b: 0,
          a: 1,
        });
      },
      status: "holds",
    },
    {
      says: "toRgba reads a space-separated hsl() with a slash alpha and luminance reads an oklch() lightness written as a number, and an rgb() with a missing channel is opaque black and a channel is held between 0 and 255",
      about: "export toRgba",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const toRgba = colorFunction(exports, "toRgba");
        const luminance = colorFunction(exports, "luminance");
        expect(toRgba("hsl(120 100% 50% / 50%)"), "space-separated hsl").toStrictEqual({
          r: 0,
          g: 255,
          b: 0,
          a: 0.5,
        });
        expect(toRgba("hsl(120deg 100% 50%)"), "hue in degrees").toStrictEqual({
          r: 0,
          g: 255,
          b: 0,
          a: 1,
        });
        expect(toRgba("hsl(120 100%, 50%)"), "mixed separators").toStrictEqual({
          r: 0,
          g: 0,
          b: 0,
          a: 1,
        });
        expect(toRgba("hsl(0 0% 100% / 300%)"), "hsl above the range").toStrictEqual({
          r: 255,
          g: 255,
          b: 255,
          a: 1,
        });
        expect(toRgba("hsl(0, 0%, 150%)"), "lightness above 100%").toStrictEqual({
          r: 255,
          g: 255,
          b: 255,
          a: 1,
        });
        expect(luminance("oklch(50 0 0)"), "a number above 1").toBe(1);
        expect(toRgba("hsl(120 120% 50% / 150%)"), "saturation above 100%").toStrictEqual({
          r: 0,
          g: 255,
          b: 0,
          a: 1,
        });
        expect(toRgba("hsl(0 200% 30%)"), "saturation held before the conversion").toStrictEqual(
          toRgba("hsl(0 100% 30%)"),
        );
        expect(toRgba("  rgb(255 0 0) \n"), "spaces around").toStrictEqual({
          r: 255,
          g: 0,
          b: 0,
          a: 1,
        });
        expect(luminance("oklch(0.9702 0 0)"), "a number").toBe(0.9702);
        expect(luminance("oklch(97.02% 0 0)"), "a percentage").toBe(0.9702);
        for (const missing of ["rgb", "rgb()", "rgb(1, 2)", "rgb(a, b, c)", "rgb(1 2 3 4 5)"]) {
          expect(toRgba(missing), missing).toStrictEqual({ r: 0, g: 0, b: 0, a: 1 });
        }
        expect(toRgba("rgb(-255 0 0)"), "a negative channel").toStrictEqual({
          r: 0,
          g: 0,
          b: 0,
          a: 1,
        });
        expect(toRgba("rgb(300 0 0 / 2)"), "above the range").toStrictEqual({
          r: 255,
          g: 0,
          b: 0,
          a: 1,
        });
      },
      status: "holds",
    },
    {
      says: "rgba gives a colour its opacity, mix a var() with transparent, write an oklch() alpha and answer black for a bad input",
      about: "export rgba",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const rgba = colorFunction(exports, "rgba");
        expect(rgba("#228BE6", 0.74), "hex").toBe("rgba(34, 139, 230, 0.74)");
        expect(rgba("rgba(1, 23, 124, 0.5)", 0.3), "rgba").toBe("rgba(1, 23, 124, 0.3)");
        expect(rgba("#1a28", 0.4), "four digits").toBe("rgba(17, 170, 34, 0.4)");
        expect(rgba("oklch(96.27% 0.0217 238.66)", 0.74), "oklch").toBe(
          "oklch(96.27% 0.0217 238.66 / 0.74)",
        );
        expect(rgba("oklch(96.27% 0.0217 238.66 / 0.14)", 0.74), "oklch with alpha").toBe(
          "oklch(96.27% 0.0217 238.66 / 0.74)",
        );
        expect(
          rgba("oklch(96.27% 0.0217 238.66 / 50%)", 0.74),
          "oklch with a percentage alpha",
        ).toBe("oklch(96.27% 0.0217 238.66 / 0.74)");
        expect(rgba("var(--color-primary)", 0.74), "var").toBe(
          "color-mix(in srgb, var(--color-primary), transparent 26%)",
        );
        for (const [color, opacity] of [
          [null, 0.74],
          ["#000000", -12],
          ["#00000", 1],
          ["#000000", 1.01],
        ] as const) {
          expect(rgba(color as never, opacity), `${String(color)} at ${opacity}`).toBe(
            "rgba(0, 0, 0, 1)",
          );
        }
      },
      status: "holds",
    },
    {
      says: "alpha is rgba under its other name",
      about: "export alpha",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        expect(Reflect.get(exports, "alpha"), "alpha").toBe(Reflect.get(exports, "rgba"));
      },
      status: "holds",
    },
    {
      says: "darken mixes a colour with black and keeps its alpha, and mixes a var() with color-mix()",
      about: "export darken",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const darken = colorFunction(exports, "darken");
        expect(darken("#12B886", 0.1), "darken hex").toBe("rgba(16, 166, 121, 1)");
        expect(darken("rgba(214, 51, 108, 0.6)", 0.5), "darken rgba").toBe(
          "rgba(107, 26, 54, 0.6)",
        );
        expect(darken("rgba(214, 51, 108, 0.6)", 1), "darken to black").toBe("rgba(0, 0, 0, 0.6)");
        expect(darken("hsla(120, 100%, 50%, 0)", 0.5), "darken zero alpha").toBe(
          "rgba(0, 128, 0, 0)",
        );
        expect(darken("rgba(255, 0, 0, 50%)", 0.1), "darken percentage alpha").toBe(
          "rgba(230, 0, 0, 0.5)",
        );
        expect(darken("var(--color-primary)", 0.1), "darken var").toBe(
          "color-mix(in srgb, var(--color-primary), black 10%)",
        );
      },
      status: "holds",
    },
    {
      says: "lighten mixes a colour with white and keeps its alpha, and mixes a var() with color-mix()",
      about: "export lighten",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const lighten = colorFunction(exports, "lighten");
        expect(lighten("#228BE6", 0.1), "lighten hex").toBe("rgba(56, 151, 233, 1)");
        expect(lighten("rgba(219, 91, 17, 0.6)", 0.5), "lighten rgba").toBe(
          "rgba(237, 173, 136, 0.6)",
        );
        expect(lighten("rgb(46, 149, 11)", 1), "lighten to white").toBe("rgba(255, 255, 255, 1)");
        expect(lighten("hsla(120, 100%, 50%, 0)", 0.5), "lighten zero alpha").toBe(
          "rgba(128, 255, 128, 0)",
        );
        expect(lighten("var(--color-primary)", 0.1), "lighten var").toBe(
          "color-mix(in srgb, var(--color-primary), white 10%)",
        );
      },
      status: "holds",
    },
    {
      says: "luminance gives the relative luminance of a colour and the lightness of an oklch()",
      about: "export luminance",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const luminance = colorFunction(exports, "luminance");
        for (const [color, expected] of [
          ["#fff", "1.00"],
          ["#000", "0.00"],
          ["#f00", "0.21"],
          ["#0f0", "0.72"],
          ["#00f", "0.07"],
          ["#ff0", "0.93"],
          ["#fff000ff", "0.84"],
          ["rgba(255, 255, 0, 0.5)", "0.93"],
          ["hsla(60, 100%, 50%, 0.5)", "0.93"],
          ["oklch(100% 100 0 0)", "1.00"],
          ["oklch(55.88% 100 0 0)", "0.56"],
        ] as const) {
          expect((luminance(color) as number).toFixed(2), color).toBe(expected);
        }
      },
      status: "holds",
    },
    {
      says: "isLightColor compares the luminance of a colour with a threshold and never calls a var() light",
      about: "export isLightColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const isLightColor = colorFunction(exports, "isLightColor");
        expect(isLightColor("#fff"), "white is light").toBe(true);
        expect(isLightColor("#000"), "black is not light").toBe(false);
        expect(isLightColor("var(--tone)"), "a var is never light").toBe(false);
        expect(isLightColor("#777", 0.5), "a threshold").toBe(false);
      },
      status: "holds",
    },
    {
      says: "colorsTuple gives a list of 10 for one colour and a given list as it is",
      about: "export colorsTuple",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const colorsTuple = colorFunction(exports, "colorsTuple");
        expect(colorsTuple("red"), "one colour").toStrictEqual(
          Array.from({ length: 10 }, () => "red"),
        );
        expect(colorsTuple(["red", "blue"]), "a list").toStrictEqual(["red", "blue"]);
      },
      status: "holds",
    },
    {
      says: "getPrimaryShade gives the shade of the scheme, 6 when the theme gives none",
      about: "export getPrimaryShade",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const getPrimaryShade = colorFunction(exports, "getPrimaryShade");
        expect(getPrimaryShade({ primaryShade: { light: 4, dark: 8 } }, "dark"), "dark").toBe(8);
        expect(getPrimaryShade({ primaryShade: { light: 4, dark: 8 } }, "light"), "light").toBe(4);
        expect(getPrimaryShade({ primaryShade: { light: 4, dark: 8 } }, "auto"), "auto").toBe(4);
        expect(getPrimaryShade({ primaryShade: 3 }, "dark"), "one shade").toBe(3);
        expect(getPrimaryShade({}, "dark"), "none given").toBe(6);
      },
      status: "holds",
    },
    {
      says: "getThemeColor gives a palette, a palette's shade and no colour as the background a filled Button of that colour paints, and a CSS colour as it is",
      about: "export getThemeColor",
      fixture: fixture("Button", {}, "Save"),
      assert: ({ container, exports, root, update }) => {
        const getThemeColor = colorFunction(exports, "getThemeColor");
        for (const none of [undefined, null, ""]) {
          expect(painted(container, getThemeColor(none, {})), String(none)).toBe(
            backgroundOf(root),
          );
        }
        for (const color of ["blue", "blue.5", "red.3", "primary"]) {
          update({ color });
          expect(painted(container, getThemeColor(color, {})), color).toBe(backgroundOf(root));
        }
        expect(getThemeColor("#FEFEFE", {}), "hex").toBe("#FEFEFE");
        expect(getThemeColor("rgba(0, 55, 12, 0.8)", {}), "rgba").toBe("rgba(0, 55, 12, 0.8)");
      },
      status: pending("getThemeColor"),
    },
    {
      says: "getThemeColor gives a palette under a theme's primaryShade the shade of the nearest scheme, as a filled Button under that theme paints it",
      about: "export getThemeColor",
      fixture: {
        ...fixture("Button", { color: "red" }, "Save"),
        provider: { props: { theme: { primaryShade: { light: 4, dark: 8 } } } },
      },
      assert: ({ container, exports, root }) => {
        const getThemeColor = colorFunction(exports, "getThemeColor");
        const themed = getThemeColor("red", { primaryShade: { light: 4, dark: 8 } });
        expect(painted(container, themed), "light").toBe(backgroundOf(root));
        expect(painted(container, themed, "dark"), "dark").toBe(
          painted(container, getThemeColor("red.8", {}), "dark"),
        );
        expect(getThemeColor(undefined, { primaryColor: "red" }), "primaryColor").toBe(
          getThemeColor("red", {}),
        );
      },
      status: pending("getThemeColor"),
    },
    {
      says: "parseThemeColor reads a palette and its shade as getThemeColor's value with the token it names, a CSS colour as it is, and white and black as the theme's",
      about: "export parseThemeColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const parseThemeColor = colorFunction(exports, "parseThemeColor");
        const getThemeColor = colorFunction(exports, "getThemeColor");
        for (const [color, name, shade] of [
          ["red", "red", undefined],
          ["orange.5", "orange", 5],
        ] as const) {
          const value = getThemeColor(color, {});
          expect(parseThemeColor({ color, theme: {} }), color).toStrictEqual({
            color: name,
            value,
            shade,
            isThemeColor: true,
            isLight: false,
            variable: String(value).slice("var(".length, -1),
          });
        }
        expect(parseThemeColor({ color: "#FEFEFE", theme: {} }), "hex").toStrictEqual({
          color: "#FEFEFE",
          value: "#FEFEFE",
          isThemeColor: false,
          isLight: true,
          shade: undefined,
          variable: undefined,
        });
        for (const [color, given, isLight] of [
          ["white", "#fff", true],
          ["black", "#222", false],
        ] as const) {
          const parsed: unknown = parseThemeColor({ color, theme: { [color]: given } });
          expect(Reflect.get(Object(parsed), "value"), color).toBe(given);
          expect(Reflect.get(Object(parsed), "isLight"), color).toBe(isLight);
          expect(Reflect.get(Object(parsed), "variable"), color).toMatch(new RegExp(`-${color}$`));
        }
        expect(() => parseThemeColor({ color: 1, theme: {} }), "a number").toThrow();
      },
      status: pending("parseThemeColor"),
    },
    {
      says: "parseThemeColor reads a theme palette's shades, its filled shade at the primaryShade of the scheme, and measures them against the theme's luminanceThreshold",
      about: "export parseThemeColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const parseThemeColor = colorFunction(exports, "parseThemeColor");
        const theme = { colors: { brand: brandShades }, primaryShade: { light: 6, dark: 3 } };
        const dark: unknown = parseThemeColor({ color: "brand", theme, colorScheme: "dark" });
        expect(Reflect.get(Object(dark), "value"), "dark").toBe("#808000");
        expect(Reflect.get(Object(dark), "variable"), "dark").toMatch(/-brand-3$/);
        const six: unknown = parseThemeColor({ color: "brand.6", theme });
        expect(Reflect.get(Object(six), "value"), "brand.6").toBe("#fa8072");
        expect(Reflect.get(Object(six), "isThemeColor"), "brand.6").toBe(true);
        expect(Reflect.get(Object(six), "isLight"), "brand.6").toBe(true);
        const light: unknown = parseThemeColor({
          color: "brand.6",
          theme: { ...theme, luminanceThreshold: 0.5 },
        });
        expect(Reflect.get(Object(light), "isLight"), "threshold 0.5").toBe(false);
      },
      status: pending("parseThemeColor"),
    },
    {
      says: "getContrastColor gives the text a filled Button of that colour draws: the white of autoContrast={false}, a palette's own text and the text computed from a shade",
      about: "export getContrastColor",
      fixture: fixture("Button", { color: "yellow.4" }, "Save"),
      assert: ({ container, exports, root, update }) => {
        const getContrastColor = colorFunction(exports, "getContrastColor");
        for (const color of ["blue", "red", "yellow.4", "blue.1", "lime.5"]) {
          update({ color, autoContrast: true });
          expect(
            painted(container, getContrastColor({ color, theme: {} }), "light", "color"),
            color,
          ).toBe(textOf(root));
          update({ autoContrast: false });
          expect(
            painted(
              container,
              getContrastColor({ color, theme: {}, autoContrast: false }),
              "light",
              "color",
            ),
            `${color} without autoContrast`,
          ).toBe(textOf(root));
          expect(
            getContrastColor({ color, theme: { autoContrast: false } }),
            `${color} under a theme without autoContrast`,
          ).toBe(getContrastColor({ color, theme: {}, autoContrast: false }));
        }
      },
      status: pending("getContrastColor"),
    },
    {
      says: "getContrastColor gives a theme palette and a CSS colour the black of a light colour or the white of a dark one, by the theme's luminanceThreshold",
      about: "export getContrastColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const getContrastColor = colorFunction(exports, "getContrastColor");
        const contrastOf = (color: string, theme: object = {}) =>
          getContrastColor({ color, theme });
        const [onLight, onDark] = [contrastOf("white"), contrastOf("black")];
        expect(onLight, "white and black").not.toBe(onDark);
        const theme = { colors: { brand: brandShades } };
        expect(contrastOf("brand", theme), "brand").toBe(onLight);
        expect(contrastOf("brand.9", theme), "brand.9").toBe(onDark);
        expect(contrastOf("brand", { ...theme, luminanceThreshold: 0.5 }), "threshold 0.5").toBe(
          onDark,
        );
        expect(contrastOf("#fefefe"), "a light hex").toBe(onLight);
        expect(contrastOf("#123456"), "a dark hex").toBe(onDark);
      },
      status: pending("getContrastColor"),
    },
    {
      says: "getPrimaryContrastColor gives the text a filled Button given no color draws, and the white of autoContrast={false} under a theme without it",
      about: "export getPrimaryContrastColor",
      fixture: fixture("Button", {}, "Save"),
      assert: ({ container, exports, root }) => {
        const getPrimaryContrastColor = colorFunction(exports, "getPrimaryContrastColor");
        const getContrastColor = colorFunction(exports, "getContrastColor");
        expect(
          painted(container, getPrimaryContrastColor({}, "light"), "light", "color"),
          "light",
        ).toBe(textOf(root));
        expect(getPrimaryContrastColor({ autoContrast: false }, "dark"), "autoContrast").toBe(
          getContrastColor({ color: "blue", theme: {}, autoContrast: false }),
        );
        expect(
          getPrimaryContrastColor(
            { primaryColor: "brand", colors: { brand: brandShades } },
            "dark",
          ),
          "a theme palette",
        ).toBe(getContrastColor({ color: "#fefefe", theme: {} }));
      },
      status: pending("getPrimaryContrastColor"),
    },
    {
      says: "getVirtualColorContrast gives the contrast of the palette the scheme takes, whatever the theme's autoContrast",
      about: "export getVirtualColorContrast",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const getVirtualColorContrast = colorFunction(exports, "getVirtualColorContrast");
        const getContrastColor = colorFunction(exports, "getContrastColor");
        const virtual = { light: "yellow", dark: "violet" };
        expect(getVirtualColorContrast(virtual, {}, "light"), "light").toBe(
          getContrastColor({ color: "yellow", theme: {} }),
        );
        expect(getVirtualColorContrast(virtual, { autoContrast: false }, "dark"), "dark").toBe(
          getContrastColor({ color: "violet", theme: {} }),
        );
      },
      status: pending("getVirtualColorContrast"),
    },
    {
      says: "getGradient gives the gradient a Button given that gradient paints, its stops at 0% and 100% written out: the given colours and angle over the theme's defaultGradient over the library's",
      about: "export getGradient",
      fixture: fixture("Button", { variant: "gradient" }, "Save"),
      assert: ({ container, exports, root, update }) => {
        const getGradient = colorFunction(exports, "getGradient");
        for (const gradient of [
          undefined,
          { from: "red", to: "blue", deg: 90 },
          { from: "red.3", to: "blue.8", deg: 90 },
          { from: "#FEFEFE", to: "#CDCDCD", deg: 0 },
          { from: "bleu", deg: 30 },
        ]) {
          update({ gradient });
          expect(
            painted(container, getGradient(gradient, {}), "light", "background-image").replaceAll(
              defaultStops,
              "",
            ),
            JSON.stringify(gradient),
          ).toBe(getComputedStyle(root).backgroundImage);
        }
        expect(getGradient({ from: "#FEFEFE", to: "#CDCDCD", deg: 0 }, {}), "deg 0").toBe(
          "linear-gradient(0deg, #FEFEFE 0%, #CDCDCD 100%)",
        );
        expect(
          getGradient({ to: "lime" }, { defaultGradient: { from: "grape", deg: 10 } }),
          "theme",
        ).toBe(getGradient({ from: "grape", to: "lime", deg: 10 }, {}));
      },
      status: pending("getGradient"),
    },
    {
      says: "virtualColor gives ten shades that point at the palette's own tokens and keeps its light and dark palettes",
      about: "export virtualColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const virtualColor = colorFunction(exports, "virtualColor");
        const getThemeColor = colorFunction(exports, "getThemeColor");
        const theme = { colors: { test: brandShades } };
        const virtual = virtualColor({ name: "test", dark: "dark", light: "gray" });
        expect(virtual, "shades").toStrictEqual(
          brandShades.map((_, shade) => getThemeColor(`test.${shade}`, theme)),
        );
        expect(Reflect.get(Object(virtual), "dark"), "dark").toBe("dark");
        expect(Reflect.get(Object(virtual), "light"), "light").toBe("gray");
      },
      status: pending("virtualColor"),
    },
    {
      says: "isVirtualColor tells a virtual colour from a list of shades",
      about: "export isVirtualColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const isVirtualColor = colorFunction(exports, "isVirtualColor");
        const virtualColor = colorFunction(exports, "virtualColor");
        expect(
          isVirtualColor(virtualColor({ name: "test", dark: "dark", light: "gray" })),
          "virtual",
        ).toBe(true);
        expect(isVirtualColor(brandShades), "shades").toBe(false);
      },
      status: pending("isVirtualColor"),
    },
    {
      says: 'env="test" gives a Collapse a transition of 0',
      about: "prop env",
      fixture: {
        ...fixture("Collapse", { expanded: true, transitionDuration: 400 }, "Content"),
        provider: { props: { env: "test" } },
      },
      assert: ({ root }) => {
        expect(computed(root, "transition-duration"), "in the test env").toBe("0s");
      },
      status: "holds",
    },
    {
      says: 'env="default" keeps a Collapse its own transition',
      about: "prop env",
      fixture: {
        ...fixture("Collapse", { expanded: true, transitionDuration: 400 }, "Content"),
        provider: { props: { env: "default" } },
      },
      assert: ({ root }) => {
        expect(computed(root, "transition-duration"), "in the default env").toBe("0.4s");
      },
      status: "holds",
    },
  ],
};
