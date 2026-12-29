import { expect } from "vite-plus/test";
import { exportedFunction, functionEntry, painted } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";

const reference = {
  props: [],
  parts: [],
  variables: [],
  exports: [
    "alpha",
    "colorsTuple",
    "darken",
    "isLightColor",
    "lighten",
    "luminance",
    "rgba",
    "toRgba",
  ],
} as const satisfies Reference;

export const colorFunctionsSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    functionEntry({
      id: "ColorTheme.toRgba.hex",
      says: "toRgba reads hex colours of 3, 4, 6 and 8 digits and an unknown string as opaque black",
      about: "export toRgba",
      assert: ({ exports }) => {
        const toRgba = exportedFunction(exports, "toRgba");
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
    }),
    functionEntry({
      id: "ColorTheme.toRgba.rgb",
      says: "toRgba reads rgb() and rgba() with commas, spaces, a slash and percentages",
      about: "export toRgba",
      assert: ({ exports }) => {
        const toRgba = exportedFunction(exports, "toRgba");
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
    }),
    functionEntry({
      id: "ColorTheme.toRgba.hsl",
      says: "toRgba reads hsl() and hsla() with a hue turned into one turn, decimals and a zero alpha",
      about: "export toRgba",
      assert: ({ exports }) => {
        const toRgba = exportedFunction(exports, "toRgba");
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
    }),
    functionEntry({
      id: "ColorTheme.toRgba.name-case",
      says: "toRgba reads a function's name in any case, as a browser does",
      about: "export toRgba",
      assert: ({ container, exports }) => {
        const toRgba = exportedFunction(exports, "toRgba");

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
    }),
    functionEntry({
      id: "ColorTheme.toRgba.hsl-modern",
      says: "toRgba reads an hsl() with spaces, a slash alpha and a hue in deg, and refuses one that mixes the separators",
      about: "export toRgba",
      assert: ({ exports }) => {
        const toRgba = exportedFunction(exports, "toRgba");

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
    }),
    functionEntry({
      id: "ColorTheme.toRgba.range",
      says: "toRgba holds each channel, saturation, lightness and alpha in its range, as a browser does",
      about: "export toRgba",
      assert: ({ container, exports }) => {
        const toRgba = exportedFunction(exports, "toRgba");

        for (const [color, held] of [
          ["rgb(300 0 0 / 2)", "rgb(255 0 0)"],
          ["rgb(-255 0 0)", "rgb(0 0 0)"],
          ["hsl(0 0% 100% / 300%)", "hsl(0 0% 100%)"],
          ["hsl(0, 0%, 150%)", "hsl(0, 0%, 100%)"],
          ["hsl(120 120% 50% / 150%)", "hsl(120 100% 50%)"],
        ] as const) {
          expect(toRgba(color), color).toStrictEqual(toRgba(held));
          expect(painted(container, color), color).toBe(painted(container, held));
        }
      },
    }),
    functionEntry({
      id: "ColorTheme.toRgba.saturation-range",
      says: "toRgba holds a saturation above 100% at 100%, whatever the browser paints, since the engines differ there",
      about: "export toRgba",
      assert: ({ exports }) => {
        const toRgba = exportedFunction(exports, "toRgba");

        for (const color of ["hsl(0 200% 30%)", "hsl(0, 200%, 30%)"]) {
          expect(toRgba(color), color).toStrictEqual({ r: 153, g: 0, b: 0, a: 1 });
        }
      },
    }),
    functionEntry({
      id: "ColorTheme.toRgba.oklch",
      says: "toRgba reads an oklch() colour as the channels the browser paints in sRGB, with a lightness and a chroma as numbers or percentages, a hue in each angle unit, none as 0, and an alpha after a slash",
      about: "export toRgba",
      assert: ({ container, exports }) => {
        const toRgba = exportedFunction(exports, "toRgba");
        const paintedInSrgb = (color: string) => {
          const [r = 0, g = 0, b = 0, a = 1] = [
            ...painted(container, `color(from ${color} srgb r g b / alpha)`).matchAll(
              /(?<=[\s(])-?[\d.]+(?:e-?\d+)?/g,
            ),
          ].map(([number]) => Number(number));
          const byte = (channel: number) => Math.round(Math.min(1, Math.max(0, channel)) * 255);
          return { r: byte(r), g: byte(g), b: byte(b), a };
        };

        for (const color of [
          "oklch(0.5 0 0)",
          "oklch(62.04% 0.195 253.83)",
          "OKLCH(.7 50% 0.4turn / 25%)",
          "oklch(0.7 0.1 100grad)",
          "oklch(0.7 0.1 2rad / 0.5)",
          "oklch(0.7 0.1 -90deg)",
          "oklch(0.7 none none)",
          "oklch(0.8 0.4 150)",
          "oklch(4e-1 5e-2 20)",
        ]) {
          expect(toRgba(color), color).toStrictEqual(paintedInSrgb(color));
        }
      },
    }),
    functionEntry({
      id: "ColorTheme.mix.oklch",
      says: "darken and lighten mix an oklch() colour as the rgba() colour it is, and keep its alpha",
      about: "export darken",
      assert: ({ exports }) => {
        const darken = exportedFunction(exports, "darken");
        const lighten = exportedFunction(exports, "lighten");

        expect(darken("oklch(0.62796 0.25768 29.234 / 0.6)", 0.5), "darken").toBe(
          "rgba(128, 0, 0, 0.6)",
        );
        expect(lighten("oklch(0.62796 0.25768 29.234 / 0.6)", 0.5), "lighten").toBe(
          "rgba(255, 128, 128, 0.6)",
        );
      },
    }),
    functionEntry({
      id: "ColorTheme.toRgba.padded",
      says: "each function that reads a colour reads it with the spaces around it left out",
      about: "export toRgba",
      assert: ({ exports }) => {
        const toRgba = exportedFunction(exports, "toRgba");
        const rgba = exportedFunction(exports, "rgba");
        const darken = exportedFunction(exports, "darken");
        const lighten = exportedFunction(exports, "lighten");
        const luminance = exportedFunction(exports, "luminance");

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
          expect(lighten(padded, 0.5), color).toBe(lighten(color, 0.5));
          expect(luminance(padded), color).toBe(luminance(color));
        }
      },
    }),
    functionEntry({
      id: "ColorTheme.toRgba.missing-channel",
      says: "toRgba reads an rgb() with a channel missing, one too many or one that is no number as opaque black",
      about: "export toRgba",
      assert: ({ exports }) => {
        const toRgba = exportedFunction(exports, "toRgba");

        for (const missing of ["rgb", "rgb()", "rgb(1, 2)", "rgb(a, b, c)", "rgb(1 2 3 4 5)"]) {
          expect(toRgba(missing), missing).toStrictEqual({ r: 0, g: 0, b: 0, a: 1 });
        }
      },
    }),
    functionEntry({
      id: "ColorTheme.toRgba.unread",
      says: "toRgba reads a colour that is no hex, rgb(), hsl() or oklch() colour as opaque black: a named colour, any other colour function and a var()",
      about: "export toRgba",
      assert: ({ exports }) => {
        const toRgba = exportedFunction(exports, "toRgba");

        for (const color of [
          "red",
          "lab(50% 0 0)",
          "oklch(50% 0)",
          "oklch(50%, 0, 0)",
          "oklch(calc(1 / 2) 0 0)",
          "oklch(0.5 1e999 0)",
          "hwb(0 0% 0%)",
          "var(--tone)",
          "",
        ]) {
          expect(toRgba(color), color).toStrictEqual({ r: 0, g: 0, b: 0, a: 1 });
        }
      },
      decision: "Q423",
    }),
    functionEntry({
      id: "ColorTheme.rgba.opacity",
      says: "rgba gives a colour its opacity, mixes a var() with transparent, writes an oklch() alpha and gives black for a colour that is no string and an opacity out of range",
      about: "export rgba",
      assert: ({ exports }) => {
        const rgba = exportedFunction(exports, "rgba");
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
    }),
    functionEntry({
      id: "ColorTheme.rgba.oklch-percent",
      says: "rgba writes the opacity in place of the percentage alpha of an oklch() colour",
      about: "export rgba",
      assert: ({ exports }) => {
        const rgba = exportedFunction(exports, "rgba");

        expect(rgba("oklch(96.27% 0.0217 238.66 / 50%)", 0.74), "a percentage").toBe(
          "oklch(96.27% 0.0217 238.66 / 0.74)",
        );
      },
    }),
    functionEntry({
      id: "ColorTheme.rgba.oklch-nested",
      says: "rgba writes the opacity of an oklch() colour that holds another function or a comment, or that is not closed, as its own alpha, a colour the browser reads",
      about: "export rgba",
      assert: ({ container, exports }) => {
        const rgba = exportedFunction(exports, "rgba");

        for (const [color, expected] of [
          ["oklch(calc(1 / 2) 0 0)", "oklch(calc(1 / 2) 0 0 / 0.7)"],
          ["oklch(50% 0 0 / calc(1 / 2))", "oklch(50% 0 0 / 0.7)"],
          ["oklch(50% 0 0", "oklch(50% 0 0 / 0.7)"],
          ["oklch(50% /* (1/2) */ 0 0)", "oklch(50% /* (1/2) */ 0 0 / 0.7)"],
        ] as const) {
          expect(rgba(color, 0.7), color).toBe(expected);
          expect(painted(container, rgba(color, 0.7)), color).toBe(
            painted(container, "oklch(0.5 0 0 / 0.7)"),
          );
        }
      },
    }),
    functionEntry({
      id: "ColorTheme.rgba.no-number",
      says: "rgba gives opaque black for an opacity that is no number, null and an empty string among them, for a var() and an oklch() colour too",
      about: "export rgba",
      assert: ({ exports }) => {
        const rgba = exportedFunction(exports, "rgba");

        for (const color of ["#f00", "oklch(50% 0 0)", "var(--tone)"]) {
          for (const opacity of [Number.NaN, null, "", "half"]) {
            expect(rgba(color, opacity), `${color} at ${String(opacity)}`).toBe("rgba(0, 0, 0, 1)");
          }
        }
      },
    }),
    functionEntry({
      id: "ColorTheme.alpha.same",
      says: "alpha is rgba under its other name",
      about: "export alpha",
      assert: ({ exports }) => {
        expect(Reflect.get(exports, "alpha"), "alpha").toBe(Reflect.get(exports, "rgba"));
      },
    }),
    functionEntry({
      id: "ColorTheme.darken.mix",
      says: "darken mixes a colour with black and keeps its alpha, and mixes a var() with color-mix()",
      about: "export darken",
      assert: ({ exports }) => {
        const darken = exportedFunction(exports, "darken");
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
    }),
    functionEntry({
      id: "ColorTheme.lighten.mix",
      says: "lighten mixes a colour with white and keeps its alpha, and mixes a var() with color-mix()",
      about: "export lighten",
      assert: ({ exports }) => {
        const lighten = exportedFunction(exports, "lighten");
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
    }),
    functionEntry({
      id: "ColorTheme.mix.no-number",
      says: "darken and lighten leave a colour as it is for an amount that is no finite number",
      about: "export darken",
      assert: ({ exports }) => {
        for (const name of ["darken", "lighten"] as const) {
          const mix = exportedFunction(exports, name);
          for (const amount of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
            for (const color of ["rgba(12, 34, 56, 0.5)", "var(--tone)"]) {
              expect(mix(color, amount), `${name} ${color} by ${amount}`).toBe(mix(color, 0));
            }
          }
        }
      },
    }),
    functionEntry({
      id: "ColorTheme.mix.numeric-text",
      says: "rgba, darken and lighten read a number written as text as that number",
      about: "export darken",
      assert: ({ exports }) => {
        for (const name of ["rgba", "darken", "lighten"] as const) {
          const change = exportedFunction(exports, name);
          for (const color of ["#ff8000", "var(--tone)"]) {
            expect(change(color, "0.25"), `${name} ${color}`).toBe(change(color, 0.25));
            expect(change(color, 0.25), `${name} ${color} changes`).not.toBe(change(color, 1));
          }
        }
      },
    }),
    functionEntry({
      id: "ColorTheme.mix.out-of-range",
      says: "darken and lighten hold every channel between 0 and 255 and the percentage of a var() between 0% and 100% for an amount out of range",
      about: "export lighten",
      assert: ({ exports }) => {
        const darken = exportedFunction(exports, "darken");
        const lighten = exportedFunction(exports, "lighten");

        expect(darken("#808080", 2), "darken by 2").toBe("rgba(0, 0, 0, 1)");
        expect(lighten("#808080", 2), "lighten by 2").toBe("rgba(255, 255, 255, 1)");
        expect(darken("#ff8000", -1), "darken by -1").toBe("rgba(255, 255, 0, 1)");
        expect(lighten("#ff8000", -1), "lighten by -1").toBe("rgba(255, 1, 0, 1)");
        for (const mix of [darken, lighten]) {
          expect(mix("var(--tone)", 2), "a var() by 2").toBe(mix("var(--tone)", 1));
          expect(mix("var(--tone)", -1), "a var() by -1").toBe(mix("var(--tone)", 0));
        }
      },
    }),
    functionEntry({
      id: "ColorTheme.luminance.relative",
      says: "luminance gives the relative luminance of a colour",
      about: "export luminance",
      assert: ({ exports }) => {
        const luminance = exportedFunction(exports, "luminance");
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
          ["oklch(1 0 0)", "1.00"],
          ["oklch(0.5588 0 0)", "0.17"],
          ["oklch(62.8% 0.2577 29.23)", "0.21"],
        ] as const) {
          expect((luminance(color) as number).toFixed(2), color).toBe(expected);
        }
      },
    }),
    functionEntry({
      id: "ColorTheme.luminance.oklch",
      says: "luminance measures an oklch() colour as the hex colour it is, so its lightness alone does not make it light, before toRgba rounds its channels",
      about: "export luminance",
      assert: ({ exports }) => {
        const luminance = exportedFunction(exports, "luminance");
        const isLightColor = exportedFunction(exports, "isLightColor");

        for (const [color, hex] of [
          ["oklch(0.62796 0.25768 29.234)", "#ff0000"],
          ["oklch(0.86644 0.29483 142.495)", "#00ff00"],
          ["OKLCH(45.201% 0.31321 264.052)", "#0000ff"],
        ] as const) {
          expect(luminance(color), color).toBeCloseTo(Number(luminance(hex)), 3);
          expect(isLightColor(color), color).toBe(isLightColor(hex));
        }
        expect(luminance("oklch(0.5 0 0)"), "a mid grey").toBeCloseTo(0.125, 6);
        expect(isLightColor("oklch(0.5 0 0)"), "a mid grey is not light").toBe(false);
      },
    }),
    functionEntry({
      id: "ColorTheme.luminance.hsl-unrounded",
      says: "luminance measures the channels of an hsl() colour before toRgba rounds them",
      about: "export luminance",
      assert: ({ exports }) => {
        const luminance = exportedFunction(exports, "luminance");

        expect(Number(luminance("hsl(30, 50.5%, 40%)")).toFixed(5), "hsl()").toBe("0.16559");
        expect(Number(luminance("rgb(154, 102, 50)")).toFixed(5), "rounded").toBe("0.16603");
      },
    }),
    functionEntry({
      id: "ColorTheme.luminance.crossover",
      says: "isLightColor given no threshold calls a colour light where black text has the higher contrast ratio, at the exact crossover",
      about: "export isLightColor",
      assert: ({ exports }) => {
        const isLightColor = exportedFunction(exports, "isLightColor");
        const luminance = exportedFunction(exports, "luminance");

        for (const color of ["#008196", "#00856e", "#767676", "#757575", "#777777"]) {
          const measured = Number(luminance(color));
          const [withBlack, withWhite] = [(measured + 0.05) / 0.05, 1.05 / (measured + 0.05)];
          expect(isLightColor(color), color).toBe(withBlack > withWhite);
        }
      },
    }),
    functionEntry({
      id: "ColorTheme.isLightColor.threshold",
      says: "isLightColor compares the luminance of a colour with a threshold and never calls a var() light",
      about: "export isLightColor",
      assert: ({ exports }) => {
        const isLightColor = exportedFunction(exports, "isLightColor");
        expect(isLightColor("#fff"), "white is light").toBe(true);
        expect(isLightColor("#000"), "black is not light").toBe(false);
        expect(isLightColor("var(--tone)"), "a var is never light").toBe(false);
        expect(isLightColor("#777", 0.5), "a threshold").toBe(false);
        expect(isLightColor("#fff", 1), "a luminance at the threshold").toBe(false);
      },
    }),
    functionEntry({
      id: "ColorTheme.colorsTuple.list",
      says: "colorsTuple gives a list of 10 for one colour and a given list as it is",
      about: "export colorsTuple",
      assert: ({ exports }) => {
        const colorsTuple = exportedFunction(exports, "colorsTuple");
        expect(colorsTuple("red"), "one colour").toStrictEqual(
          Array.from({ length: 10 }, () => "red"),
        );
        expect(colorsTuple(["red", "blue"]), "a list").toStrictEqual(["red", "blue"]);
      },
    }),
  ],
};
