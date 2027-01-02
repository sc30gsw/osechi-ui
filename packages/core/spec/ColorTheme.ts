import { expect } from "vite-plus/test";
import {
  backgroundOf,
  brandShades,
  exportedFunction,
  fixture,
  functionEntry,
  painted,
  pickedText,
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
    "getPrimaryShade",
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

const defaultStops = / 0%| 100%/g;

export const colorThemeSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    functionEntry({
      id: "ColorTheme.getPrimaryShade.scheme",
      says: "getPrimaryShade gives the shade of the scheme",
      about: "export getPrimaryShade",
      assert: ({ exports }) => {
        const getPrimaryShade = exportedFunction(exports, "getPrimaryShade");
        expect(getPrimaryShade({ primaryShade: { light: 4, dark: 8 } }, "dark"), "dark").toBe(8);
        expect(getPrimaryShade({ primaryShade: { light: 4, dark: 8 } }, "light"), "light").toBe(4);
        expect(getPrimaryShade({ primaryShade: { light: 4, dark: 8 } }, "auto"), "auto").toBe(4);
        expect(getPrimaryShade({ primaryShade: 3 }, "dark"), "one shade").toBe(3);
      },
    }),
    functionEntry({
      id: "ColorTheme.getPrimaryShade.default",
      says: "getPrimaryShade gives 6 in both schemes when the theme gives no primaryShade, or one that is no shade",
      about: "export getPrimaryShade",
      assert: ({ exports }) => {
        const getPrimaryShade = exportedFunction(exports, "getPrimaryShade");

        for (const scheme of ["light", "dark", "auto"]) {
          expect(getPrimaryShade({}, scheme), scheme).toBe(6);
          expect(getPrimaryShade({ primaryShade: 10 }, scheme), `10, ${scheme}`).toBe(6);
        }
      },
    }),
    {
      id: "ColorTheme.getThemeColor.button",
      says: "getThemeColor gives a palette, a palette's shade and no colour as the background a filled Button of that colour paints, and a CSS colour as it is",
      about: "export getThemeColor",
      fixture: fixture("Button", {}, "Save"),
      assert: ({ container, exports, root, update }) => {
        const getThemeColor = exportedFunction(exports, "getThemeColor");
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
        const getThemeColor = exportedFunction(exports, "getThemeColor");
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
        const getThemeColor = exportedFunction(exports, "getThemeColor");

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
    functionEntry({
      id: "ColorTheme.parseThemeColor.palette",
      says: "parseThemeColor reads a palette and its shade as getThemeColor's value with the token it names, a CSS colour as it is, and white and black as the theme's",
      about: "export parseThemeColor",
      assert: ({ exports }) => {
        const parseThemeColor = exportedFunction(exports, "parseThemeColor");
        const getThemeColor = exportedFunction(exports, "getThemeColor");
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
    }),
    functionEntry({
      id: "ColorTheme.parseThemeColor.theme-palette",
      says: "parseThemeColor reads a theme palette's shades, its filled shade at the primaryShade of the scheme, and measures them against the theme's luminanceThreshold",
      about: "export parseThemeColor",
      assert: ({ exports }) => {
        const parseThemeColor = exportedFunction(exports, "parseThemeColor");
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
    }),
    functionEntry({
      id: "ColorTheme.parseThemeColor.dimmed",
      says: "parseThemeColor reads dimmed as the token it is held in, which is never light",
      about: "export parseThemeColor",
      assert: ({ exports }) => {
        const parseThemeColor = exportedFunction(exports, "parseThemeColor");
        const getThemeColor = exportedFunction(exports, "getThemeColor");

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
    }),
    functionEntry({
      id: "ColorTheme.parseThemeColor.bright",
      says: "parseThemeColor reads bright as the theme's white in the dark scheme and its black in every other",
      about: "export parseThemeColor",
      assert: ({ exports }) => {
        const parseThemeColor = exportedFunction(exports, "parseThemeColor");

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
    }),
    functionEntry({
      id: "ColorTheme.parseThemeColor.css",
      says: "parseThemeColor reads a CSS colour with a decimal point as it is, with no shade",
      about: "export parseThemeColor",
      assert: ({ exports }) => {
        const parseThemeColor = exportedFunction(exports, "parseThemeColor");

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
    }),
    functionEntry({
      id: "ColorTheme.parseThemeColor.no-string",
      says: "parseThemeColor throws for a colour that is no string",
      about: "export parseThemeColor",
      assert: ({ exports }) => {
        const parseThemeColor = exportedFunction(exports, "parseThemeColor");

        for (const color of [1, null, undefined, true]) {
          expect(() => parseThemeColor({ color, theme: {} }), String(color)).toThrow();
        }
      },
    }),
    functionEntry({
      id: "ColorTheme.parseThemeColor.unread",
      says: "parseThemeColor reads text that names no colour, a palette's shade that is none among it, as the theme's primary colour",
      about: "export parseThemeColor",
      assert: ({ exports }) => {
        const parseThemeColor = exportedFunction(exports, "parseThemeColor");

        const theme = { primaryColor: "red" };
        const primary = parseThemeColor({ color: "red", theme });
        for (const color of ["bleu", "", "red.10", "red.x", "inherit"]) {
          expect(parseThemeColor({ color, theme }), color).toStrictEqual(primary);
        }
      },
    }),
    {
      id: "ColorTheme.parseThemeColor.name-case",
      says: "parseThemeColor reads a colour's name as color takes it, in lower case: one in capitals is the theme's primary colour",
      about: "export parseThemeColor",
      fixture: unbuiltButton({}),
      assert: ({ exports, root, update }) => {
        const parseThemeColor = exportedFunction(exports, "parseThemeColor");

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
    functionEntry({
      id: "ColorTheme.parseThemeColor.oklch",
      says: "parseThemeColor's isLight measures the luminance of an oklch() colour in sRGB, so it agrees with the text getContrastColor gives a colour that sRGB holds",
      about: "export parseThemeColor",
      assert: ({ container, exports }) => {
        const parseThemeColor = exportedFunction(exports, "parseThemeColor");
        const getContrastColor = exportedFunction(exports, "getContrastColor");

        for (const [color, isLight, text] of [
          ["oklch(0.5 0 0)", false, pickedText.white],
          ["oklch(0.7 0 0)", true, pickedText.black],
        ] as const) {
          const parsed: unknown = parseThemeColor({ color, theme: {} });
          expect(Reflect.get(Object(parsed), "isLight"), `isLight of ${color}`).toBe(isLight);
          expect(painted(container, getContrastColor({ color, theme: {} })), color).toBe(text);
        }
      },
    }),
    {
      id: "ColorTheme.contrast.button",
      says: "getContrastColor gives the text a filled Button of that colour draws: the white of autoContrast={false}, a palette's own text and the text computed from a shade",
      about: "export getContrastColor",
      fixture: fixture("Button", { color: "yellow.4" }, "Save"),
      assert: ({ container, exports, root, update }) => {
        const getContrastColor = exportedFunction(exports, "getContrastColor");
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
    functionEntry({
      id: "ColorTheme.contrast.theme-palette",
      says: "getContrastColor gives a theme palette's shade and a CSS colour the black of a light colour or the white of a dark one, by the theme's luminanceThreshold, and a theme palette without a shade its own contrast token",
      about: "export getContrastColor",
      assert: ({ exports }) => {
        const getContrastColor = exportedFunction(exports, "getContrastColor");
        const getThemeColor = exportedFunction(exports, "getThemeColor");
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
    }),
    {
      id: "ColorTheme.contrast.primary",
      says: "getPrimaryContrastColor gives the text a filled Button given no color draws, and the white of autoContrast={false} under a theme without it",
      about: "export getPrimaryContrastColor",
      fixture: fixture("Button", {}, "Save"),
      assert: ({ container, exports, root }) => {
        const getPrimaryContrastColor = exportedFunction(exports, "getPrimaryContrastColor");
        const getContrastColor = exportedFunction(exports, "getContrastColor");
        const getThemeColor = exportedFunction(exports, "getThemeColor");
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
    functionEntry({
      id: "ColorTheme.contrast.virtual",
      says: "getVirtualColorContrast gives the contrast of the palette the scheme takes, whatever the theme's autoContrast",
      about: "export getVirtualColorContrast",
      assert: ({ exports }) => {
        const getVirtualColorContrast = exportedFunction(exports, "getVirtualColorContrast");
        const getContrastColor = exportedFunction(exports, "getContrastColor");
        const virtual = { light: "yellow", dark: "violet" };
        expect(getVirtualColorContrast(virtual, {}, "light"), "light").toBe(
          getContrastColor({ color: "yellow", theme: {} }),
        );
        expect(getVirtualColorContrast(virtual, { autoContrast: false }, "dark"), "dark").toBe(
          getContrastColor({ color: "violet", theme: {} }),
        );
      },
    }),
    functionEntry({
      id: "ColorTheme.contrast.default-on",
      says: "getContrastColor picks the text by the colour unless autoContrast is false, given or the theme's",
      about: "export getContrastColor",
      assert: ({ exports }) => {
        const getContrastColor = exportedFunction(exports, "getContrastColor");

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
      decision: "Q80",
    }),
    functionEntry({
      id: "ColorTheme.contrast.default-threshold",
      says: "getContrastColor gives the text of the higher contrast ratio when the theme gives no luminanceThreshold",
      about: "export getContrastColor",
      assert: ({ exports }) => {
        const getContrastColor = exportedFunction(exports, "getContrastColor");

        const contrastOf = (color: string, theme: object = {}) =>
          getContrastColor({ color, theme });
        const [black, white] = [contrastOf("#fff"), contrastOf("#000")];
        expect(contrastOf("#888888"), "a luminance of 0.246").toBe(black);
        expect(contrastOf("#888888", { luminanceThreshold: 0.3 }), "a threshold of 0.3").toBe(
          white,
        );
        expect(contrastOf("#707070"), "a luminance of 0.162").toBe(white);
      },
    }),
    functionEntry({
      id: "ColorTheme.contrast.browser-read",
      says: "getContrastColor of a colour only the browser reads gives the CSS that picks black or white by its luminance there",
      about: "export getContrastColor",
      assert: ({ container, exports }) => {
        const getContrastColor = exportedFunction(exports, "getContrastColor");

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
    }),
    {
      id: "ColorTheme.getGradient.button",
      says: "getGradient gives the gradient a Button given that gradient paints, its stops at 0% and 100% written out: the given colours and angle over the theme's defaultGradient over the library's",
      about: "export getGradient",
      fixture: fixture("Button", { variant: "gradient" }, "Save"),
      assert: ({ container, exports, root, update }) => {
        const getGradient = exportedFunction(exports, "getGradient");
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
    functionEntry({
      id: "ColorTheme.getGradient.default",
      says: "getGradient given none, under a theme that gives none, is the library's own, from #228be6 to #15aabf at 45 degrees, and an angle not given is 45 degrees",
      about: "export getGradient",
      assert: ({ exports }) => {
        const getGradient = exportedFunction(exports, "getGradient");

        const own = "linear-gradient(45deg, #228be6 0%, #15aabf 100%)";
        expect(getGradient(undefined, {}), "none").toBe(own);
        expect(getGradient({}, {}), "empty").toBe(own);
        expect(
          getGradient(undefined, { defaultGradient: { from: "#fff", to: "#000" } }),
          "no deg",
        ).toBe("linear-gradient(45deg, #fff 0%, #000 100%)");
      },
    }),
    functionEntry({
      id: "ColorTheme.getGradient.unread",
      says: "getGradient reads a stop that names no colour as one not given, so the theme's default stop paints",
      about: "export getGradient",
      assert: ({ exports }) => {
        const getGradient = exportedFunction(exports, "getGradient");

        const theme = { defaultGradient: { from: "grape", to: "lime", deg: 10 } };
        for (const from of ["bleu", "", "red.10", "RGB(1 2 3)"]) {
          expect(getGradient({ from, to: "red" }, theme), from).toBe(
            getGradient({ from: "grape", to: "red" }, theme),
          );
        }
      },
    }),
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
        const getGradient = exportedFunction(exports, "getGradient");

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
        const getGradient = exportedFunction(exports, "getGradient");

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
    functionEntry({
      id: "ColorTheme.virtualColor.shades",
      says: "virtualColor gives ten shades that point at the palette's own tokens and keeps its name and its light and dark palettes",
      about: "export virtualColor",
      assert: ({ exports }) => {
        const virtualColor = exportedFunction(exports, "virtualColor");
        const getThemeColor = exportedFunction(exports, "getThemeColor");
        const theme = { colors: { test: brandShades } };
        const virtual = virtualColor({ name: "test", dark: "dark", light: "gray" });
        expect(virtual, "shades").toStrictEqual(
          brandShades.map((_, shade) => getThemeColor(`test.${shade}`, theme)),
        );
        expect(Reflect.get(Object(virtual), "name"), "name").toBe("test");
        expect(Reflect.get(Object(virtual), "dark"), "dark").toBe("dark");
        expect(Reflect.get(Object(virtual), "light"), "light").toBe("gray");
      },
    }),
    functionEntry({
      id: "ColorTheme.virtualColor.layers",
      says: "the contrast functions read a virtual colour over another as the palette at the end in the scheme, with a shade given too",
      about: "export virtualColor",
      assert: ({ exports }) => {
        const virtualColor = exportedFunction(exports, "virtualColor");
        const getContrastColor = exportedFunction(exports, "getContrastColor");
        const getVirtualColorContrast = exportedFunction(exports, "getVirtualColorContrast");
        const shadesOf = (color: string) => brandShades.map(() => color);
        const theme = {
          colors: {
            pale: shadesOf("#eeeeee"),
            deep: shadesOf("#111111"),
            pair: virtualColor({ name: "pair", light: "pale", dark: "deep" }),
            top: virtualColor({ name: "top", light: "pair", dark: "pair" }),
          },
        };
        const top = { light: "top", dark: "top" };
        for (const [colorScheme, lit] of [
          ["light", "#fff"],
          ["dark", "#000"],
        ] as const) {
          const expected = getContrastColor({ color: lit, theme });
          expect(getContrastColor({ color: "top.3", theme, colorScheme }), colorScheme).toBe(
            expected,
          );
          expect(getVirtualColorContrast(top, theme, colorScheme, 3), colorScheme).toBe(expected);
        }
      },
    }),
    functionEntry({
      id: "ColorTheme.virtualColor.detect",
      says: "isVirtualColor tells a virtual colour from a list of shades",
      about: "export isVirtualColor",
      assert: ({ exports }) => {
        const isVirtualColor = exportedFunction(exports, "isVirtualColor");
        const virtualColor = exportedFunction(exports, "virtualColor");
        expect(
          isVirtualColor(virtualColor({ name: "test", dark: "dark", light: "gray" })),
          "virtual",
        ).toBe(true);
        expect(isVirtualColor(brandShades), "shades").toBe(false);
      },
    }),
    functionEntry({
      id: "ColorTheme.createTheme.identity",
      says: "createTheme gives back the theme it is given",
      about: "export createTheme",
      assert: ({ exports }) => {
        const createTheme = exportedFunction(exports, "createTheme");

        const theme = { primaryColor: "red", colors: { brand: brandShades } };
        expect(createTheme(theme), "the theme").toBe(theme);
      },
    }),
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
