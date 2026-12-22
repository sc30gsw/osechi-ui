import { expect } from "vite-plus/test";
import {
  backgroundOf,
  brandShades,
  fixture,
  testColours,
  textOf,
  unbuiltButton,
} from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";

const reference = {
  props: [],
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
    "createTheme",
  ],
} as const satisfies Reference;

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

const pickedText = {
  black: "color(srgb-linear 0 0 0)",
  white: "color(srgb-linear 1 1 1)",
} as const;

const defaultStops = / 0%| 100%/g;

function colorFunction(
  exports: Readonly<Record<string, unknown>>,
  name: string,
): (...given: unknown[]) => unknown {
  const found: unknown = Reflect.get(exports, name);
  expect(typeof found, name).toBe("function");
  return (...given) => Reflect.apply(Object(found), undefined, given);
}

export const colorThemeSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "ColorTheme.toRgba.hex",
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
      id: "ColorTheme.toRgba.rgb",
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
      id: "ColorTheme.toRgba.hsl",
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
      id: "ColorTheme.toRgba.name-case",
      says: "toRgba reads a function's name in any case, as a browser does",
      about: "export toRgba",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ container, exports }) => {
        const toRgba = colorFunction(exports, "toRgba");

        for (const color of ["rgb(12 34 56)", "rgba(12, 34, 56, 0.5)", "hsl(120, 100%, 50%)"]) {
          const [name = "", rest = ""] = color.split("(");
          for (const written of [name.toUpperCase(), name.replace("r", "R").replace("h", "H")]) {
            const upper = `${written}(${rest}`;
            expect(toRgba(upper), upper).toStrictEqual(toRgba(color));
            expect(painted(container, upper), upper).toBe(painted(container, color));
          }
        }
        expect(toRgba("RGB(12 34 56)"), "RGB()").toStrictEqual({ r: 12, g: 34, b: 56, a: 1 });
      },
      status: "holds",
    },
    {
      id: "ColorTheme.toRgba.hsl-modern",
      says: "toRgba reads an hsl() with spaces, a slash alpha and a hue in deg, and refuses one that mixes the separators",
      about: "export toRgba",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const toRgba = colorFunction(exports, "toRgba");

        const green = { r: 0, g: 255, b: 0, a: 1 };
        expect(toRgba("hsl(120 100% 50% / 50%)"), "spaces").toStrictEqual({ ...green, a: 0.5 });
        expect(toRgba("hsl(120deg 100% 50%)"), "hue in degrees").toStrictEqual(green);
        expect(toRgba("hsl(120 100%, 50%)"), "mixed separators").toStrictEqual({
          r: 0,
          g: 0,
          b: 0,
          a: 1,
        });
      },
      status: "holds",
    },
    {
      id: "ColorTheme.toRgba.range",
      says: "toRgba holds each channel, saturation, lightness and alpha in its range, as a browser does",
      about: "export toRgba",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ container, exports }) => {
        const toRgba = colorFunction(exports, "toRgba");

        for (const [color, held] of [
          ["rgb(300 0 0 / 2)", "rgb(255 0 0)"],
          ["rgb(-255 0 0)", "rgb(0 0 0)"],
          ["hsl(0 0% 100% / 300%)", "hsl(0 0% 100%)"],
          ["hsl(0, 0%, 150%)", "hsl(0, 0%, 100%)"],
          ["hsl(120 120% 50% / 150%)", "hsl(120 100% 50%)"],
          ["hsl(0 200% 30%)", "hsl(0 100% 30%)"],
        ] as const) {
          expect(toRgba(color), color).toStrictEqual(toRgba(held));
          expect(painted(container, color), color).toBe(painted(container, held));
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.toRgba.padded",
      says: "each function that reads a colour reads it with the spaces around it left out",
      about: "export toRgba",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const toRgba = colorFunction(exports, "toRgba");
        const rgba = colorFunction(exports, "rgba");
        const darken = colorFunction(exports, "darken");
        const luminance = colorFunction(exports, "luminance");

        for (const color of [
          "rgb(255 0 0)",
          "#f00",
          "hsl(0 100% 50%)",
          "oklch(50% 0 0)",
          "var(--tone)",
        ]) {
          const padded = `  ${color} \n`;
          expect(toRgba(padded), color).toStrictEqual(toRgba(color));
          expect(rgba(padded, 0.5), color).toBe(rgba(color, 0.5));
          expect(darken(padded, 0.5), color).toBe(darken(color, 0.5));
          expect(luminance(padded), color).toBe(luminance(color));
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.toRgba.missing-channel",
      says: "toRgba reads an rgb() with a channel missing, one too many or one that is no number as opaque black",
      about: "export toRgba",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const toRgba = colorFunction(exports, "toRgba");

        for (const missing of ["rgb", "rgb()", "rgb(1, 2)", "rgb(a, b, c)", "rgb(1 2 3 4 5)"]) {
          expect(toRgba(missing), missing).toStrictEqual({ r: 0, g: 0, b: 0, a: 1 });
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.toRgba.unread",
      says: "toRgba reads a colour that is no hex, rgb() or hsl() colour as opaque black: a named colour, any other colour function and a var()",
      about: "export toRgba",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const toRgba = colorFunction(exports, "toRgba");

        for (const color of [
          "red",
          "lab(50% 0 0)",
          "oklch(50% 0 0)",
          "hwb(0 0% 0%)",
          "var(--tone)",
          "",
        ]) {
          expect(toRgba(color), color).toStrictEqual({ r: 0, g: 0, b: 0, a: 1 });
        }
      },
      status: "holds",
      decision: "Q423",
    },
    {
      id: "ColorTheme.rgba.opacity",
      says: "rgba gives a colour its opacity, mixes a var() with transparent, writes an oklch() alpha and gives black for a colour that is no string and an opacity out of range",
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
      id: "ColorTheme.rgba.oklch-percent",
      says: "rgba writes the opacity in place of the percentage alpha of an oklch() colour",
      about: "export rgba",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const rgba = colorFunction(exports, "rgba");

        expect(rgba("oklch(96.27% 0.0217 238.66 / 50%)", 0.74), "a percentage").toBe(
          "oklch(96.27% 0.0217 238.66 / 0.74)",
        );
      },
      status: "holds",
    },
    {
      id: "ColorTheme.rgba.oklch-nested",
      says: "rgba writes the opacity of an oklch() colour that holds another function as its own alpha, a colour the browser reads",
      about: "export rgba",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ container, exports }) => {
        const rgba = colorFunction(exports, "rgba");

        for (const [color, expected] of [
          ["oklch(calc(1 / 2) 0 0)", "oklch(calc(1 / 2) 0 0 / 0.7)"],
          ["oklch(50% 0 0 / calc(1 / 2))", "oklch(50% 0 0 / 0.7)"],
        ] as const) {
          expect(rgba(color, 0.7), color).toBe(expected);
          expect(painted(container, rgba(color, 0.7)), color).toBe(
            painted(container, "oklch(0.5 0 0 / 0.7)"),
          );
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.rgba.no-number",
      says: "rgba gives opaque black for an opacity that is no number, for a var() and an oklch() colour too",
      about: "export rgba",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const rgba = colorFunction(exports, "rgba");

        for (const color of ["#f00", "oklch(50% 0 0)", "var(--tone)"]) {
          expect(rgba(color, Number.NaN), color).toBe("rgba(0, 0, 0, 1)");
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.alpha.same",
      says: "alpha is rgba under its other name",
      about: "export alpha",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        expect(Reflect.get(exports, "alpha"), "alpha").toBe(Reflect.get(exports, "rgba"));
      },
      status: "holds",
    },
    {
      id: "ColorTheme.darken.mix",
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
      id: "ColorTheme.lighten.mix",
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
      id: "ColorTheme.mix.no-number",
      says: "darken and lighten leave a colour as it is for an amount that is no finite number",
      about: "export darken",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        for (const name of ["darken", "lighten"] as const) {
          const mix = colorFunction(exports, name);
          for (const amount of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
            for (const color of ["rgba(12, 34, 56, 0.5)", "var(--tone)"]) {
              expect(mix(color, amount), `${name} ${color} by ${amount}`).toBe(mix(color, 0));
            }
          }
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.mix.out-of-range",
      says: "darken and lighten hold every channel between 0 and 255 and the percentage of a var() between 0% and 100% for an amount out of range",
      about: "export lighten",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const darken = colorFunction(exports, "darken");
        const lighten = colorFunction(exports, "lighten");

        expect(darken("#808080", 2), "darken by 2").toBe("rgba(0, 0, 0, 1)");
        expect(lighten("#808080", 2), "lighten by 2").toBe("rgba(255, 255, 255, 1)");
        expect(darken("#ff8000", -1), "darken by -1").toBe("rgba(255, 255, 0, 1)");
        expect(lighten("#ff8000", -1), "lighten by -1").toBe("rgba(255, 1, 0, 1)");
        for (const mix of [darken, lighten]) {
          expect(mix("var(--tone)", 2), "a var() by 2").toBe(mix("var(--tone)", 1));
          expect(mix("var(--tone)", -1), "a var() by -1").toBe(mix("var(--tone)", 0));
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.luminance.relative",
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
      id: "ColorTheme.luminance.oklch-number",
      says: "luminance reads an oklch() lightness written as a number, held between 0 and 1, as it reads a percentage",
      about: "export luminance",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const luminance = colorFunction(exports, "luminance");

        expect(luminance("oklch(0.9702 0 0)"), "a number").toBe(0.9702);
        expect(luminance("oklch(97.02% 0 0)"), "a percentage").toBe(0.9702);
        expect(luminance("OKLCH(0.9702 0 0)"), "in capitals").toBe(0.9702);
        expect(luminance("oklch(50 0 0)"), "a number above 1").toBe(1);
      },
      status: "holds",
    },
    {
      id: "ColorTheme.luminance.hsl-unrounded",
      says: "luminance measures the channels of an hsl() colour before toRgba rounds them",
      about: "export luminance",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const luminance = colorFunction(exports, "luminance");

        expect(Number(luminance("hsl(30, 50.5%, 40%)")).toFixed(5), "hsl()").toBe("0.16559");
        expect(Number(luminance("rgb(154, 102, 50)")).toFixed(5), "rounded").toBe("0.16603");
      },
      status: "holds",
    },
    {
      id: "ColorTheme.luminance.crossover",
      says: "isLightColor given no threshold calls a colour light where black text has the higher contrast ratio, at the exact crossover",
      about: "export isLightColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const isLightColor = colorFunction(exports, "isLightColor");
        const luminance = colorFunction(exports, "luminance");

        for (const color of ["#008196", "#00856e", "#767676", "#757575", "#777777"]) {
          const measured = Number(luminance(color));
          const [withBlack, withWhite] = [(measured + 0.05) / 0.05, 1.05 / (measured + 0.05)];
          expect(isLightColor(color), color).toBe(withBlack > withWhite);
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.isLightColor.threshold",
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
      id: "ColorTheme.colorsTuple.list",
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
      id: "ColorTheme.getPrimaryShade.scheme",
      says: "getPrimaryShade gives the shade of the scheme",
      about: "export getPrimaryShade",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const getPrimaryShade = colorFunction(exports, "getPrimaryShade");
        expect(getPrimaryShade({ primaryShade: { light: 4, dark: 8 } }, "dark"), "dark").toBe(8);
        expect(getPrimaryShade({ primaryShade: { light: 4, dark: 8 } }, "light"), "light").toBe(4);
        expect(getPrimaryShade({ primaryShade: { light: 4, dark: 8 } }, "auto"), "auto").toBe(4);
        expect(getPrimaryShade({ primaryShade: 3 }, "dark"), "one shade").toBe(3);
      },
      status: "holds",
    },
    {
      id: "ColorTheme.getPrimaryShade.default",
      says: "getPrimaryShade gives 6 in both schemes when the theme gives no primaryShade",
      about: "export getPrimaryShade",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const getPrimaryShade = colorFunction(exports, "getPrimaryShade");

        for (const scheme of ["light", "dark", "auto"]) {
          expect(getPrimaryShade({}, scheme), scheme).toBe(6);
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.getThemeColor.button",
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
        for (const color of ["blue", "blue.5", "red.3", "primary", "blue.contrast", "bleu"]) {
          update({ color });
          expect(painted(container, getThemeColor(color, {})), color).toBe(backgroundOf(root));
        }
        expect(getThemeColor("#FEFEFE", {}), "hex").toBe("#FEFEFE");
        expect(getThemeColor("rgba(0, 55, 12, 0.8)", {}), "rgba").toBe("rgba(0, 55, 12, 0.8)");
      },
      status: "holds",
    },
    {
      id: "ColorTheme.getThemeColor.primary-shade",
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
      status: "holds",
    },
    {
      id: "ColorTheme.getThemeColor.text-colours",
      says: "getThemeColor gives dimmed and bright as the c style prop paints them, bright the theme's black in the light scheme and its white in the dark",
      about: "export getThemeColor",
      fixture: {
        ...fixture("Box", {}, "Content"),
        provider: { props: { theme: { black: testColours.olive, white: testColours.salmon } } },
      },
      assert: ({ container, exports, root, update }) => {
        const getThemeColor = colorFunction(exports, "getThemeColor");

        for (const color of ["dimmed", "bright"]) {
          update({ c: color });
          expect(painted(container, getThemeColor(color, {}), "light", "color"), color).toBe(
            textOf(root),
          );
        }
        expect(painted(container, getThemeColor("bright", {})), "light").toBe(testColours.olive);
        expect(painted(container, getThemeColor("bright", {}), "dark"), "dark").toBe(
          testColours.salmon,
        );
      },
      status: "holds",
    },
    {
      id: "ColorTheme.parseThemeColor.palette",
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
      },
      status: "holds",
    },
    {
      id: "ColorTheme.parseThemeColor.theme-palette",
      says: "parseThemeColor reads a theme palette's shades, its filled shade at the primaryShade of the scheme, and measures them against the theme's luminanceThreshold",
      about: "export parseThemeColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const parseThemeColor = colorFunction(exports, "parseThemeColor");
        const theme = { colors: { brand: brandShades }, primaryShade: { light: 6, dark: 3 } };
        const dark: unknown = parseThemeColor({ color: "brand", theme, colorScheme: "dark" });
        expect(Reflect.get(Object(dark), "value"), "dark").toBe("#808000");
        expect(Reflect.get(Object(dark), "variable"), "dark").toMatch(/-brand-3$/);
        for (const colorScheme of ["light", "auto", undefined] as const) {
          const read: unknown = parseThemeColor({ color: "brand", theme, colorScheme });
          expect(Reflect.get(Object(read), "value"), String(colorScheme)).toBe("#fa8072");
        }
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
      status: "holds",
    },
    {
      id: "ColorTheme.parseThemeColor.dimmed",
      says: "parseThemeColor reads dimmed as the token it is held in, which is never light",
      about: "export parseThemeColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const parseThemeColor = colorFunction(exports, "parseThemeColor");
        const getThemeColor = colorFunction(exports, "getThemeColor");

        for (const colorScheme of ["light", "dark"] as const) {
          const value = getThemeColor("dimmed", {});
          expect(
            parseThemeColor({ color: "dimmed", theme: {}, colorScheme }),
            colorScheme,
          ).toStrictEqual({
            color: "dimmed",
            value,
            shade: undefined,
            isThemeColor: false,
            isLight: false,
            variable: String(value).slice("var(".length, -1),
          });
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.parseThemeColor.bright",
      says: "parseThemeColor reads bright as the theme's white in the dark scheme and its black in every other",
      about: "export parseThemeColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const parseThemeColor = colorFunction(exports, "parseThemeColor");

        const theme = { white: "#fefefe", black: "#010101" };
        for (const [colorScheme, name] of [
          ["dark", "white"],
          ["light", "black"],
          [undefined, "black"],
        ] as const) {
          const named = parseThemeColor({ color: name, theme, colorScheme });
          expect(
            parseThemeColor({ color: "bright", theme, colorScheme }),
            String(colorScheme),
          ).toStrictEqual({ ...Object(named), color: "bright" });
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.parseThemeColor.css",
      says: "parseThemeColor reads a CSS colour with a decimal point as it is, with no shade",
      about: "export parseThemeColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const parseThemeColor = colorFunction(exports, "parseThemeColor");

        const color = "rgba(0, 55, 12, 0.8)";
        expect(parseThemeColor({ color, theme: {} }), color).toStrictEqual({
          color,
          value: color,
          shade: undefined,
          isThemeColor: false,
          isLight: false,
          variable: undefined,
        });
      },
      status: "holds",
    },
    {
      id: "ColorTheme.parseThemeColor.no-string",
      says: "parseThemeColor throws for a colour that is no string",
      about: "export parseThemeColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const parseThemeColor = colorFunction(exports, "parseThemeColor");

        for (const color of [1, null, undefined, true]) {
          expect(() => parseThemeColor({ color, theme: {} }), String(color)).toThrow();
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.parseThemeColor.unread",
      says: "parseThemeColor reads text that names no colour, a palette's shade that is none among it, as the theme's primary colour",
      about: "export parseThemeColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const parseThemeColor = colorFunction(exports, "parseThemeColor");

        const theme = { primaryColor: "red" };
        const primary = parseThemeColor({ color: "red", theme });
        for (const color of ["bleu", "", "red.10", "red.x", "inherit"]) {
          expect(parseThemeColor({ color, theme }), color).toStrictEqual(primary);
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.parseThemeColor.name-case",
      says: "parseThemeColor reads a colour's name as color takes it, in lower case: one in capitals is the theme's primary colour",
      about: "export parseThemeColor",
      fixture: unbuiltButton({}),
      assert: ({ exports, root, update }) => {
        const parseThemeColor = colorFunction(exports, "parseThemeColor");

        const unnamed = backgroundOf(root);
        const primary = parseThemeColor({ color: "primary", theme: {} });
        for (const color of ["RGB(1 2 3)", "Red", "BLUE.3"]) {
          update({ color });
          expect(backgroundOf(root), color).toBe(unnamed);
          expect(parseThemeColor({ color, theme: {} }), color).toStrictEqual(primary);
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.parseThemeColor.oklch",
      says: "parseThemeColor's isLight reads the lightness of an oklch() colour as its luminance, while getContrastColor gives the text the browser finds to contrast more",
      about: "export parseThemeColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ container, exports }) => {
        const parseThemeColor = colorFunction(exports, "parseThemeColor");
        const getContrastColor = colorFunction(exports, "getContrastColor");

        const color = "oklch(0.5 0 0)";
        const parsed: unknown = parseThemeColor({ color, theme: {} });
        expect(Reflect.get(Object(parsed), "isLight"), "isLight").toBe(true);
        expect(painted(container, getContrastColor({ color, theme: {} })), "text").toBe(
          pickedText.white,
        );
      },
      status: "holds",
    },
    {
      id: "ColorTheme.contrast.button",
      says: "getContrastColor gives the text a filled Button of that colour draws: the white of autoContrast={false}, a palette's own text and the text computed from a shade",
      about: "export getContrastColor",
      fixture: fixture("Button", { color: "yellow.4" }, "Save"),
      assert: ({ container, exports, root, update }) => {
        const getContrastColor = colorFunction(exports, "getContrastColor");
        for (const color of [
          "blue",
          "red",
          "yellow.4",
          "blue.1",
          "lime.5",
          "blue.contrast",
          "bleu",
        ]) {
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
      status: "holds",
    },
    {
      id: "ColorTheme.contrast.theme-palette",
      says: "getContrastColor gives a theme palette's shade and a CSS colour the black of a light colour or the white of a dark one, by the theme's luminanceThreshold, and a theme palette without a shade its own contrast token",
      about: "export getContrastColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const getContrastColor = colorFunction(exports, "getContrastColor");
        const getThemeColor = colorFunction(exports, "getThemeColor");
        const contrastOf = (color: string, theme: object = {}) =>
          getContrastColor({ color, theme });
        const [onLight, onDark] = [contrastOf("white"), contrastOf("black")];
        expect(onLight, "white and black").not.toBe(onDark);
        const theme = { colors: { brand: brandShades } };
        expect(contrastOf("brand.6", theme), "brand.6").toBe(onLight);
        expect(contrastOf("brand.9", theme), "brand.9").toBe(onDark);
        expect(contrastOf("brand.6", { ...theme, luminanceThreshold: 0.5 }), "threshold 0.5").toBe(
          onDark,
        );
        expect(contrastOf("brand", { ...theme, primaryShade: 9 }), "brand").toBe(
          getThemeColor("brand.contrast", theme),
        );
        expect(contrastOf("#fefefe"), "a light hex").toBe(onLight);
        expect(contrastOf("#123456"), "a dark hex").toBe(onDark);
      },
      status: "holds",
    },
    {
      id: "ColorTheme.contrast.primary",
      says: "getPrimaryContrastColor gives the text a filled Button given no color draws, and the white of autoContrast={false} under a theme without it",
      about: "export getPrimaryContrastColor",
      fixture: fixture("Button", {}, "Save"),
      assert: ({ container, exports, root }) => {
        const getPrimaryContrastColor = colorFunction(exports, "getPrimaryContrastColor");
        const getContrastColor = colorFunction(exports, "getContrastColor");
        const getThemeColor = colorFunction(exports, "getThemeColor");
        const theme = { primaryColor: "brand", colors: { brand: brandShades } };
        expect(
          painted(container, getPrimaryContrastColor({}, "light"), "light", "color"),
          "light",
        ).toBe(textOf(root));
        expect(getPrimaryContrastColor({ autoContrast: false }, "dark"), "autoContrast").toBe(
          getContrastColor({ color: "blue", theme: {}, autoContrast: false }),
        );
        expect(getPrimaryContrastColor(theme, "dark"), "a theme palette").toBe(
          getThemeColor("brand.contrast", theme),
        );
      },
      status: "holds",
    },
    {
      id: "ColorTheme.contrast.virtual",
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
      status: "holds",
    },
    {
      id: "ColorTheme.contrast.default-on",
      says: "getContrastColor picks the text by the colour unless autoContrast is false, given or the theme's",
      about: "export getContrastColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const getContrastColor = colorFunction(exports, "getContrastColor");

        const contrastOf = (given: object) =>
          getContrastColor({ color: "#fefefe", theme: {}, ...given });
        const white = contrastOf({ autoContrast: false });
        expect(contrastOf({}), "none given").not.toBe(white);
        expect(contrastOf({ autoContrast: null }), "null").not.toBe(white);
        expect(contrastOf({ theme: { autoContrast: false } }), "the theme's").toBe(white);
        expect(
          contrastOf({ theme: { autoContrast: false }, autoContrast: true }),
          "given",
        ).not.toBe(white);
      },
      status: "holds",
      decision: "Q80",
    },
    {
      id: "ColorTheme.contrast.default-threshold",
      says: "getContrastColor gives the text of the higher contrast ratio when the theme gives no luminanceThreshold",
      about: "export getContrastColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const getContrastColor = colorFunction(exports, "getContrastColor");

        const contrastOf = (color: string, theme: object = {}) =>
          getContrastColor({ color, theme });
        const [black, white] = [contrastOf("#fff"), contrastOf("#000")];
        expect(contrastOf("#888888"), "a luminance of 0.246").toBe(black);
        expect(contrastOf("#888888", { luminanceThreshold: 0.3 }), "a threshold of 0.3").toBe(
          white,
        );
        expect(contrastOf("#707070"), "a luminance of 0.162").toBe(white);
      },
      status: "holds",
    },
    {
      id: "ColorTheme.contrast.browser-read",
      says: "getContrastColor of a colour only the browser reads gives the CSS that picks black or white by its luminance there",
      about: "export getContrastColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ container, exports }) => {
        const getContrastColor = colorFunction(exports, "getContrastColor");

        const { black, white } = pickedText;
        for (const [color, expected] of [
          ["yellow.3", black],
          ["navy", white],
          ["lab(90% 0 0)", black],
          ["oklch(0.5 0 0)", white],
          ["oklch(0.7 0 0)", black],
        ] as const) {
          expect(painted(container, getContrastColor({ color, theme: {} })), color).toBe(expected);
        }
        const bright = getContrastColor({ color: "bright", theme: {} });
        expect(painted(container, bright), "bright in the light scheme").toBe(white);
        expect(painted(container, bright, "dark"), "bright in the dark scheme").toBe(black);
      },
      status: "holds",
    },
    {
      id: "ColorTheme.getGradient.button",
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
      status: "holds",
    },
    {
      id: "ColorTheme.getGradient.default",
      says: "getGradient given none, under a theme that gives none, is the library's own, from #228be6 to #15aabf at 45 degrees, and an angle not given is 45 degrees",
      about: "export getGradient",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const getGradient = colorFunction(exports, "getGradient");

        const own = "linear-gradient(45deg, #228be6 0%, #15aabf 100%)";
        expect(getGradient(undefined, {}), "none").toBe(own);
        expect(getGradient({}, {}), "empty").toBe(own);
        expect(
          getGradient(undefined, { defaultGradient: { from: "#fff", to: "#000" } }),
          "no deg",
        ).toBe("linear-gradient(45deg, #fff 0%, #000 100%)");
      },
      status: "holds",
    },
    {
      id: "ColorTheme.getGradient.unread",
      says: "getGradient reads a stop that names no colour as one not given, so the theme's default stop paints",
      about: "export getGradient",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const getGradient = colorFunction(exports, "getGradient");

        const theme = { defaultGradient: { from: "grape", to: "lime", deg: 10 } };
        for (const from of ["bleu", "", "red.10", "RGB(1 2 3)"]) {
          expect(getGradient({ from, to: "red" }, theme), from).toBe(
            getGradient({ from: "grape", to: "red" }, theme),
          );
        }
      },
      status: "holds",
    },
    {
      id: "ColorTheme.getGradient.primary-shade",
      says: "a palette as a stop gives the shade the theme's primaryShade picks in the nearest scheme, as a Button given that gradient under that theme paints it",
      about: "export getGradient",
      fixture: {
        ...fixture(
          "Button",
          { variant: "gradient", gradient: { from: "red", to: "blue", deg: 90 } },
          "Save",
        ),
        provider: { props: { theme: { primaryShade: { light: 4, dark: 8 } } } },
      },
      assert: ({ container, exports, root }) => {
        const getGradient = colorFunction(exports, "getGradient");

        const theme = { primaryShade: { light: 4, dark: 8 } };
        const gradient = { from: "red", to: "blue", deg: 90 };
        const image = (given: object, scheme: string) =>
          painted(container, getGradient(given, {}), scheme, "background-image");
        const themed = (scheme: string) =>
          painted(container, getGradient(gradient, theme), scheme, "background-image");
        expect(themed("light"), "light").toBe(
          image({ from: "red.4", to: "blue.4", deg: 90 }, "light"),
        );
        expect(themed("dark"), "dark").toBe(
          image({ from: "red.8", to: "blue.8", deg: 90 }, "dark"),
        );
        expect(themed("light").replaceAll(defaultStops, ""), "a Button").toBe(
          getComputedStyle(root).backgroundImage,
        );
      },
      status: "holds",
    },
    {
      id: "ColorTheme.getGradient.text-colours",
      says: "a stop may be dimmed or bright, in getGradient and in the gradient of a Button",
      about: "export getGradient",
      fixture: fixture(
        "Button",
        { variant: "gradient", gradient: { from: "bright", to: "dimmed", deg: 90 } },
        "Save",
      ),
      assert: ({ container, exports, root }) => {
        const getGradient = colorFunction(exports, "getGradient");

        expect(
          painted(
            container,
            getGradient({ from: "bright", to: "dimmed", deg: 90 }, {}),
            "light",
            "background-image",
          ).replaceAll(defaultStops, ""),
        ).toBe(getComputedStyle(root).backgroundImage);
      },
      status: "holds",
    },
    {
      id: "ColorTheme.virtualColor.shades",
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
      status: "holds",
    },
    {
      id: "ColorTheme.virtualColor.detect",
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
      status: "holds",
    },
    {
      id: "ColorTheme.createTheme.identity",
      says: "createTheme gives back the theme it is given",
      about: "export createTheme",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const createTheme = colorFunction(exports, "createTheme");

        const theme = { primaryColor: "red", colors: { brand: brandShades } };
        expect(createTheme(theme), "the theme").toBe(theme);
      },
      status: "holds",
    },
    {
      id: "ColorTheme.createTheme.colours",
      says: "a theme's colors, primaryColor and primaryShade reach a Button given no color",
      about: "export createTheme",
      fixture: {
        ...fixture("Button", {}, "Save"),
        provider: {
          props: {
            theme: { colors: { brand: brandShades }, primaryColor: "brand", primaryShade: 3 },
          },
        },
      },
      assert: ({ root }) => {
        expect(backgroundOf(root), "background").toBe(testColours.olive);
      },
      status: "holds",
    },
    {
      id: "ColorTheme.createTheme.white-black",
      says: "a theme's white and black are what color white and color black paint",
      about: "export createTheme",
      fixture: {
        ...fixture("Button", { color: "white" }, "Save"),
        provider: { props: { theme: { white: testColours.salmon, black: testColours.olive } } },
      },
      assert: ({ root, update }) => {
        expect(backgroundOf(root), "white").toBe(testColours.salmon);
        update({ color: "black" });
        expect(backgroundOf(root), "black").toBe(testColours.olive);
      },
      status: "holds",
    },
    {
      id: "ColorTheme.createTheme.auto-contrast",
      says: "a theme's autoContrast is that of a Button given none",
      about: "export createTheme",
      fixture: {
        ...fixture("Button", { color: "#fefefe" }, "Save"),
        provider: { props: { theme: { autoContrast: false } } },
      },
      assert: ({ root, update }) => {
        expect(textOf(root), "the theme's").toBe("rgb(255, 255, 255)");
        update({ autoContrast: true });
        expect(textOf(root), "its own").toBe(pickedText.black);
      },
      status: "holds",
    },
    {
      id: "ColorTheme.createTheme.luminance-threshold",
      says: "a theme's luminanceThreshold is the luminance above which a Button's text is black",
      about: "export createTheme",
      fixture: {
        ...fixture("Button", { color: "#888888" }, "Save"),
        provider: { props: { theme: { luminanceThreshold: 0.3 } } },
      },
      assert: ({ root, update }) => {
        expect(textOf(root), "a luminance of 0.246 under 0.3").toBe(pickedText.white);
        update({ color: "#aaaaaa" });
        expect(textOf(root), "a luminance of 0.402").toBe(pickedText.black);
      },
      status: "holds",
    },
    {
      id: "ColorTheme.createTheme.default-gradient",
      says: "a theme's defaultGradient is that of a Button given none",
      about: "export createTheme",
      fixture: {
        ...fixture("Button", { variant: "gradient" }, "Save"),
        provider: {
          props: { theme: { defaultGradient: { from: "#f00", to: "#00f", deg: 90 } } },
        },
      },
      assert: ({ root }) => {
        expect(getComputedStyle(root).backgroundImage).toBe(
          "linear-gradient(90deg, rgb(255, 0, 0), rgb(0, 0, 255))",
        );
      },
      status: "holds",
    },
  ],
};
