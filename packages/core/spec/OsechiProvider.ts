import { expect, vi } from "vite-plus/test";
import { backgroundOf, brandShades, computed, fixture, textOf } from "#/spec/fixtures.ts";
import type { Fixture, FunctionSpec, PropsOf, Reference, Rendered } from "#/spec/format.ts";

const reference = {
  props: [
    "children",
    "colorSchemeManager",
    "cssVariablesResolver",
    "cssVariablesSelector",
    "defaultColorScheme",
    "env",
    "forceColorScheme",
    "getRootElement",
    "getStyleNonce",
    "inherit",
    "theme",
    "withCssVariables",
  ],
  parts: [],
  variables: [],
  exports: [
    "createColorScheme",
    "createComputedColorScheme",
    "createEnv",
    "localStorageColorSchemeManager",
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

function exported(
  exports: Readonly<Record<string, unknown>>,
  name: string,
): (...given: unknown[]) => unknown {
  const found: unknown = Reflect.get(exports, name);
  expect(typeof found, name).toBe("function");
  return (...given) => Reflect.apply(Object(found), undefined, given);
}

const schemeAttribute = "data-osechi-color-scheme";
const schemeRootMark = "data-spec-scheme-root";
const storageKey = "osechi-color-scheme-value";
const stoppedTransitions = 'style[data-osechi-rules="transition-stop"]';

type ProviderProps = PropsOf<"OsechiProvider">;
type Scheme = NonNullable<ProviderProps["defaultColorScheme"]>;
type Manager = NonNullable<ProviderProps["colorSchemeManager"]>;
type Theme = NonNullable<ProviderProps["theme"]>;
type Controls = {
  readonly colorScheme: () => Scheme;
  readonly setColorScheme: (scheme: Scheme) => void;
  readonly toggleColorScheme: () => void;
  readonly clearColorScheme: () => void;
};

function schemeRoot(): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[${schemeRootMark}]`);
  if (found === null) throw new Error("The provider under test holds no element for its scheme.");
  return found;
}

function schemeRootOnceMounted(): HTMLElement | undefined {
  return document.querySelector<HTMLElement>(`[${schemeRootMark}]`) ?? undefined;
}

function provider(props: ProviderProps): Fixture {
  return fixture("OsechiProvider", { getRootElement: schemeRootOnceMounted, ...props }, [
    fixture("Box", { [schemeRootMark]: "", p: "sm", m: "md" }, "Content"),
  ]);
}

function insideAThemed(inner: ProviderProps): Fixture {
  return fixture(
    "OsechiProvider",
    {
      getRootElement: schemeRootOnceMounted,
      colorSchemeManager: inMemory("dark").manager,
      getStyleNonce: () => "spec-nonce",
      env: "test",
      cssVariablesSelector: "[data-spec-outer]",
      theme: {
        primaryColor: "grape",
        defaultRadius: "9px",
        spacing: { sm: "3px", md: "5px" },
        components: { Box: { defaultProps: { "data-outer": "" } } },
      },
    },
    [
      fixture("Box", { "data-spec-outer": "", p: "sm", m: "md" }, [
        fixture("OsechiProvider", inner, [
          fixture(
            "Box",
            {
              [schemeRootMark]: "",
              p: "sm",
              m: "md",
              style: (theme: Theme) => ({
                "--spec-merged": `${theme.primaryColor} ${theme.spacing?.sm} ${theme.spacing?.md}`,
              }),
            },
            "Content",
          ),
        ]),
      ]),
    ],
  );
}

function inMemory(first?: Scheme) {
  let held = first;
  let told: ((scheme: Scheme) => void) | undefined;
  const manager: Manager = {
    get: (fallback) => held ?? fallback,
    set: (scheme) => {
      held = scheme;
    },
    clear: () => {
      held = undefined;
    },
    subscribe: (onUpdate) => {
      told = onUpdate;
    },
    unsubscribe: () => {
      told = undefined;
    },
  };
  return { manager, held: () => held, tell: (scheme: Scheme) => told?.(scheme) };
}

const told = inMemory();

function managerFrom(exports: Rendered["exports"], options: { key?: string } = {}): Manager {
  return exported(exports, "localStorageColorSchemeManager")(options) as Manager;
}

function controlsOf(
  { exports, inside }: Pick<Rendered, "exports" | "inside">,
  options?: { readonly keepTransitions?: boolean },
) {
  return inside(() => ({
    ...(exported(exports, "createColorScheme")(options) as Controls),
    computedColorScheme: exported(exports, "createComputedColorScheme")() as () => Scheme,
  }));
}

async function writes(scheme: string, when: string): Promise<void> {
  await expect
    .poll(() => schemeRoot().getAttribute(schemeAttribute), { message: when })
    .toBe(scheme);
}

function stopsSeen(container: HTMLElement) {
  const nonces: string[] = [];
  const watch = new MutationObserver((changes) => {
    for (const added of changes.flatMap(({ addedNodes }) => [...addedNodes])) {
      if (added instanceof HTMLStyleElement && added.matches(stoppedTransitions)) {
        nonces.push(added.nonce);
      }
    }
  });
  watch.observe(container, { childList: true, subtree: true });
  return { nonces, [Symbol.dispose]: () => watch.disconnect() };
}

function inStorage(key: string, value?: string) {
  if (value === undefined) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  return { [Symbol.dispose]: () => localStorage.removeItem(key) };
}

function storedByAnotherPage(key: string, newValue: string | null): void {
  if (newValue === null) localStorage.removeItem(key);
  else localStorage.setItem(key, newValue);
  window.dispatchEvent(new StorageEvent("storage", { key, newValue, storageArea: localStorage }));
}

export const osechiProviderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "OsechiProvider.scheme.attribute",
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
      id: "OsechiProvider.manager.shape",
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
      id: "OsechiProvider.variables.both-schemes",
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
      id: "OsechiProvider.variables.light",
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
      id: "OsechiProvider.variables.dark",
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
        const toRgba = exported(exports, "toRgba");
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
        const toRgba = exported(exports, "toRgba");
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
        const toRgba = exported(exports, "toRgba");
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
        const toRgba = exported(exports, "toRgba");
        const luminance = exported(exports, "luminance");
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
        const rgba = exported(exports, "rgba");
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
        const darken = exported(exports, "darken");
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
        const lighten = exported(exports, "lighten");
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
        const luminance = exported(exports, "luminance");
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
        const isLightColor = exported(exports, "isLightColor");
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
        const colorsTuple = exported(exports, "colorsTuple");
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
        const getPrimaryShade = exported(exports, "getPrimaryShade");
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
        const getThemeColor = exported(exports, "getThemeColor");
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
      says: "getThemeColor gives a palette under a theme's primaryShade the shade of the nearest scheme, as a filled Button under that theme paints it",
      about: "export getThemeColor",
      fixture: {
        ...fixture("Button", { color: "red" }, "Save"),
        provider: { props: { theme: { primaryShade: { light: 4, dark: 8 } } } },
      },
      assert: ({ container, exports, root }) => {
        const getThemeColor = exported(exports, "getThemeColor");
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
      says: "parseThemeColor reads a palette and its shade as getThemeColor's value with the token it names, a CSS colour as it is, and white and black as the theme's",
      about: "export parseThemeColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const parseThemeColor = exported(exports, "parseThemeColor");
        const getThemeColor = exported(exports, "getThemeColor");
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
      status: "holds",
    },
    {
      says: "parseThemeColor reads a theme palette's shades, its filled shade at the primaryShade of the scheme, and measures them against the theme's luminanceThreshold",
      about: "export parseThemeColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const parseThemeColor = exported(exports, "parseThemeColor");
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
      status: "holds",
    },
    {
      says: "getContrastColor gives the text a filled Button of that colour draws: the white of autoContrast={false}, a palette's own text and the text computed from a shade",
      about: "export getContrastColor",
      fixture: fixture("Button", { color: "yellow.4" }, "Save"),
      assert: ({ container, exports, root, update }) => {
        const getContrastColor = exported(exports, "getContrastColor");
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
      says: "getContrastColor gives a theme palette's shade and a CSS colour the black of a light colour or the white of a dark one, by the theme's luminanceThreshold, and a theme palette without a shade its own contrast token",
      about: "export getContrastColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const getContrastColor = exported(exports, "getContrastColor");
        const getThemeColor = exported(exports, "getThemeColor");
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
      says: "getPrimaryContrastColor gives the text a filled Button given no color draws, and the white of autoContrast={false} under a theme without it",
      about: "export getPrimaryContrastColor",
      fixture: fixture("Button", {}, "Save"),
      assert: ({ container, exports, root }) => {
        const getPrimaryContrastColor = exported(exports, "getPrimaryContrastColor");
        const getContrastColor = exported(exports, "getContrastColor");
        const getThemeColor = exported(exports, "getThemeColor");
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
      says: "getVirtualColorContrast gives the contrast of the palette the scheme takes, whatever the theme's autoContrast",
      about: "export getVirtualColorContrast",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const getVirtualColorContrast = exported(exports, "getVirtualColorContrast");
        const getContrastColor = exported(exports, "getContrastColor");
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
      says: "getGradient gives the gradient a Button given that gradient paints, its stops at 0% and 100% written out: the given colours and angle over the theme's defaultGradient over the library's",
      about: "export getGradient",
      fixture: fixture("Button", { variant: "gradient" }, "Save"),
      assert: ({ container, exports, root, update }) => {
        const getGradient = exported(exports, "getGradient");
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
      says: "virtualColor gives ten shades that point at the palette's own tokens and keeps its light and dark palettes",
      about: "export virtualColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const virtualColor = exported(exports, "virtualColor");
        const getThemeColor = exported(exports, "getThemeColor");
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
      says: "isVirtualColor tells a virtual colour from a list of shades",
      about: "export isVirtualColor",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const isVirtualColor = exported(exports, "isVirtualColor");
        const virtualColor = exported(exports, "virtualColor");
        expect(
          isVirtualColor(virtualColor({ name: "test", dark: "dark", light: "gray" })),
          "virtual",
        ).toBe(true);
        expect(isVirtualColor(brandShades), "shades").toBe(false);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.env.test",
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
      id: "OsechiProvider.env.default",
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
    {
      id: "OsechiProvider.scheme.light",
      says: "a provider given no scheme, with nothing stored, writes light",
      about: "prop defaultColorScheme",
      fixture: provider({ colorSchemeManager: inMemory().manager }),
      assert: async (rendered) => {
        const { colorScheme, computedColorScheme } = controlsOf(rendered);
        await writes("light", "the attribute");
        expect([colorScheme(), computedColorScheme()], "held, computed").toEqual([
          "light",
          "light",
        ]);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.scheme.auto",
      says: "defaultColorScheme auto is held as auto and written as the scheme the system prefers",
      about: "prop defaultColorScheme",
      fixture: provider({
        defaultColorScheme: "auto",
        colorSchemeManager: inMemory().manager,
      }),
      assert: async (rendered) => {
        const { colorScheme, computedColorScheme } = controlsOf(rendered);
        const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
        await writes(system, "the attribute");
        expect([colorScheme(), computedColorScheme()], "held, computed").toEqual(["auto", system]);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.scheme.system-changes",
      says: "a provider that holds auto writes the other scheme when the system's preference changes",
      about: "prop defaultColorScheme",
      fixture: provider({ colorSchemeManager: inMemory().manager }),
      assert: async ({ exports, inside }) => {
        const system = Object.assign(new EventTarget(), { matches: false });
        const media = vi
          .spyOn(window, "matchMedia")
          .mockReturnValue(system as unknown as MediaQueryList);
        const root = document.createElement("div");
        try {
          inside(() =>
            exported(
              exports,
              "OsechiProvider",
            )({
              defaultColorScheme: "auto",
              colorSchemeManager: inMemory().manager,
              getRootElement: () => root,
            }),
          );
          const written = () => root.getAttribute(schemeAttribute);
          await expect.poll(written, { message: "a light system" }).toBe("light");
          system.matches = true;
          system.dispatchEvent(new Event("change"));
          await expect.poll(written, { message: "a dark system" }).toBe("dark");
        } finally {
          media.mockRestore();
        }
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.scheme.default-changes",
      says: "a new defaultColorScheme is written while nothing is stored",
      about: "prop defaultColorScheme",
      fixture: provider({
        defaultColorScheme: "light",
        colorSchemeManager: inMemory().manager,
      }),
      assert: async ({ update }) => {
        await writes("light", "the first default");
        update({ defaultColorScheme: "dark" });
        await writes("dark", "the next default");
      },
      status: "holds",
      decision: "Q506",
    },
    {
      id: "OsechiProvider.force.over-stored",
      says: "forceColorScheme is written over the stored scheme and the default, and the stored scheme comes back when it goes",
      about: "prop forceColorScheme",
      fixture: provider({
        defaultColorScheme: "light",
        forceColorScheme: "light",
        colorSchemeManager: inMemory("dark").manager,
      }),
      assert: async ({ update }) => {
        await writes("light", "forced light over a stored dark");
        update({ forceColorScheme: undefined });
        await writes("dark", "no force");
        update({ forceColorScheme: "light" });
        await writes("light", "forced again");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.force.refuses-controls",
      says: "under forceColorScheme no control stores, clears or writes a scheme or stops a transition",
      about: "prop forceColorScheme",
      fixture: provider({
        forceColorScheme: "dark",
      }),
      assert: async (rendered) => {
        using _stored = inStorage(storageKey, "auto");
        const controls = controlsOf(rendered);
        await writes("dark", "forced");
        controls.setColorScheme("light");
        controls.toggleColorScheme();
        controls.clearColorScheme();
        await Promise.resolve();
        expect(rendered.container.querySelector(stoppedTransitions), "the stop").toBeNull();
        expect(localStorage.getItem(storageKey), "stored").toBe("auto");
        await writes("dark", "after the controls");
      },
      status: "holds",
      decision: "Q506",
    },
    {
      id: "OsechiProvider.controls.set",
      says: "setColorScheme writes the scheme and gives it to the manager",
      about: "export createColorScheme",
      fixture: provider({}),
      assert: async (rendered) => {
        using _stored = inStorage(storageKey);
        const { colorScheme, setColorScheme } = controlsOf(rendered);
        for (const scheme of ["dark", "light", "auto"] as const) {
          setColorScheme(scheme);
          await expect.poll(colorScheme, { message: "held" }).toBe(scheme);
          expect(localStorage.getItem(storageKey), "stored").toBe(scheme);
        }
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.controls.toggle",
      says: "toggleColorScheme stores and writes the other of light and dark than the one written, from auto too",
      about: "export createColorScheme",
      fixture: provider({
        defaultColorScheme: "auto",
      }),
      assert: async (rendered) => {
        using _stored = inStorage(storageKey);
        const { computedColorScheme, toggleColorScheme } = controlsOf(rendered);
        const [first, other] =
          computedColorScheme() === "dark" ? ["dark", "light"] : ["light", "dark"];
        await writes(String(first), "auto");
        toggleColorScheme();
        await writes(String(other), "toggled");
        toggleColorScheme();
        await writes(String(first), "toggled back");
        expect(localStorage.getItem(storageKey), "stored").toBe(first);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.controls.clear",
      says: "clearColorScheme empties the storage and writes the default",
      about: "export createColorScheme",
      fixture: provider({
        defaultColorScheme: "dark",
      }),
      assert: async (rendered) => {
        using _stored = inStorage(storageKey);
        const { clearColorScheme, setColorScheme } = controlsOf(rendered);
        setColorScheme("light");
        await writes("light", "set");
        clearColorScheme();
        await writes("dark", "cleared");
        expect(localStorage.getItem(storageKey), "stored").toBeNull();
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.controls.computed",
      says: "createComputedColorScheme gives the forced scheme over the stored one",
      about: "export createComputedColorScheme",
      fixture: provider({
        forceColorScheme: "dark",
        colorSchemeManager: inMemory("light").manager,
      }),
      assert: async (rendered) => {
        const { computedColorScheme } = controlsOf(rendered);
        await writes("dark", "the attribute");
        expect(computedColorScheme(), "computed").toBe("dark");
        rendered.update({ forceColorScheme: undefined });
        expect(computedColorScheme(), "with no force").toBe("light");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.controls.outside",
      says: "createColorScheme and createComputedColorScheme outside every provider throw an error that names them",
      about: "export createColorScheme",
      fixture: fixture("Box", {}, [fixture("Box", {}, "Content")]),
      assert: ({ exports, inside }) => {
        for (const name of ["createColorScheme", "createComputedColorScheme"]) {
          expect(() => inside(exported(exports, name)), name).toThrow(name);
        }
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.controls.stops-transitions",
      says: "a change of the scheme turns the page's transitions off, with the provider's nonce, and on again after it is written",
      about: "export createColorScheme",
      fixture: provider({
        colorSchemeManager: inMemory().manager,
        getStyleNonce: () => "spec-nonce",
      }),
      assert: async (rendered) => {
        const { setColorScheme } = controlsOf(rendered);
        await writes("light", "first");
        using stops = stopsSeen(rendered.container);
        setColorScheme("dark");
        await writes("dark", "set");
        await expect
          .poll(() => rendered.container.querySelector(stoppedTransitions), {
            message: "after the change",
          })
          .toBeNull();
        expect(stops.nonces, "the nonce of the one stop").toEqual(["spec-nonce"]);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.controls.keep-transitions",
      says: "createColorScheme({ keepTransitions: true }) leaves the page's transitions on",
      about: "export createColorScheme",
      fixture: provider({ colorSchemeManager: inMemory().manager }),
      assert: async (rendered) => {
        const { setColorScheme } = controlsOf(rendered, { keepTransitions: true });
        await writes("light", "first");
        using stops = stopsSeen(rendered.container);
        setColorScheme("dark");
        await writes("dark", "set");
        expect(stops.nonces, "stops seen").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.manager.reads-stored",
      says: "the stored scheme is written over the default",
      about: "prop colorSchemeManager",
      fixture: provider({
        defaultColorScheme: "light",
        colorSchemeManager: inMemory("dark").manager,
      }),
      assert: () => writes("dark", "the attribute"),
      status: "holds",
    },
    {
      id: "OsechiProvider.manager.unknown-stored",
      says: "a stored value other than light, dark and auto counts as nothing stored",
      about: "export localStorageColorSchemeManager",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const manager = managerFrom(exports, { key: "osechi-spec-unknown" });
        for (const value of ["light", "dark", "auto"]) {
          using _stored = inStorage("osechi-spec-unknown", value);
          expect(manager.get("light"), value).toBe(value);
        }
        for (const value of ["Dark", "", "null", "blue"]) {
          using _stored = inStorage("osechi-spec-unknown", value);
          expect(manager.get("dark"), JSON.stringify(value)).toBe("dark");
        }
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.manager.storage-refuses",
      says: "a local storage that throws gives the default, and a set it refuses warns in a development build and still changes the scheme",
      about: "export localStorageColorSchemeManager",
      fixture: provider({
        defaultColorScheme: "dark",
      }),
      assert: async (rendered) => {
        await writes("dark", "first");
        const refuse = () => {
          throw new DOMException("no", "SecurityError");
        };
        const refusals = (["getItem", "setItem", "removeItem"] as const).map((method) =>
          vi.spyOn(Storage.prototype, method).mockImplementation(refuse),
        );
        const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        try {
          expect(managerFrom(rendered.exports).get("auto"), "get").toBe("auto");
          controlsOf(rendered).setColorScheme("light");
          await writes("light", "set");
          expect(warn, "warnings").toHaveBeenCalledExactlyOnceWith(
            expect.stringContaining(storageKey),
          );
        } finally {
          for (const mocked of [...refusals, warn]) mocked.mockRestore();
        }
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.manager.other-page",
      says: "a scheme that another page stores under the manager's key is written, and one under another key is not",
      about: "export localStorageColorSchemeManager",
      fixture: provider({}),
      assert: async () => {
        using _stored = inStorage(storageKey);
        using _other = inStorage(`${storageKey}-2`);
        await writes("light", "first");
        storedByAnotherPage(storageKey, "dark");
        await writes("dark", "its key");
        storedByAnotherPage(`${storageKey}-2`, "light");
        await Promise.resolve();
        await writes("dark", "another key");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.manager.other-page-removes",
      says: "a stored scheme that another page removes or replaces with an unknown value gives the default",
      about: "export localStorageColorSchemeManager",
      fixture: provider({}),
      assert: async () => {
        using _stored = inStorage(storageKey);
        for (const gone of [null, "blue"]) {
          storedByAnotherPage(storageKey, "dark");
          await writes("dark", "stored");
          storedByAnotherPage(storageKey, gone);
          await writes("light", `then ${gone}`);
        }
      },
      status: "holds",
      decision: "Q506",
    },
    {
      id: "OsechiProvider.manager.given",
      says: "a manager given as colorSchemeManager is told of every set and clear, and what it tells is written",
      about: "prop colorSchemeManager",
      fixture: provider({ colorSchemeManager: told.manager }),
      assert: async (rendered) => {
        const { clearColorScheme, setColorScheme } = controlsOf(rendered);
        await writes("light", "first");
        setColorScheme("dark");
        expect(told.held(), "set").toBe("dark");
        await writes("dark", "set");
        clearColorScheme();
        expect(told.held(), "cleared").toBeUndefined();
        await writes("light", "cleared");
        told.tell("dark");
        await writes("dark", "told");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.root.element",
      says: "getRootElement names the element that carries the scheme, one inside the provider too, and <html> keeps its own",
      about: "prop getRootElement",
      fixture: provider({
        defaultColorScheme: "dark",
        colorSchemeManager: inMemory().manager,
      }),
      assert: async () => {
        const page = document.documentElement.getAttribute(schemeAttribute);
        await writes("dark", "the element");
        expect(document.documentElement.getAttribute(schemeAttribute), "<html>").toBe(page);
        expect(page, "<html> before").not.toBe("dark");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.root.none",
      says: "a getRootElement that gives undefined writes the scheme nowhere, and the controls still hold it",
      about: "prop getRootElement",
      fixture: provider({
        defaultColorScheme: "dark",
        getRootElement: () => undefined,
        colorSchemeManager: inMemory().manager,
      }),
      assert: async (rendered) => {
        const { computedColorScheme } = controlsOf(rendered);
        await Promise.resolve();
        expect(computedColorScheme(), "computed").toBe("dark");
        expect(schemeRoot().hasAttribute(schemeAttribute), "the element").toBe(false);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.nested.passes-on",
      says: "a provider inside another with no getRootElement passes the outer scheme and its controls on",
      about: "prop getRootElement",
      fixture: fixture(
        "OsechiProvider",
        { getRootElement: schemeRootOnceMounted, colorSchemeManager: inMemory("dark").manager },
        [fixture("OsechiProvider", {}, [fixture("Box", { [schemeRootMark]: "" }, "Content")])],
      ),
      assert: async (rendered) => {
        const { computedColorScheme, setColorScheme } = controlsOf(rendered);
        await writes("dark", "outer");
        expect(computedColorScheme(), "read inside").toBe("dark");
        setColorScheme("light");
        await writes("light", "set inside");
      },
      status: "holds",
      decision: "Q506",
    },
    {
      id: "OsechiProvider.nested.own-root",
      says: "a provider inside another with a getRootElement has a scheme of its own",
      about: "prop getRootElement",
      fixture: fixture(
        "OsechiProvider",
        {
          getRootElement: () => undefined,
          defaultColorScheme: "light",
          colorSchemeManager: inMemory().manager,
        },
        [provider({ defaultColorScheme: "dark", colorSchemeManager: inMemory().manager })],
      ),
      assert: async (rendered) => {
        await writes("dark", "the inner element");
        expect(controlsOf(rendered).computedColorScheme(), "read inside").toBe("dark");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.nested.refuses-scheme-props",
      says: "a provider inside another given a scheme prop and no getRootElement throws an error that names both",
      about: "prop getRootElement",
      fixture: provider({ colorSchemeManager: inMemory().manager }),
      assert: ({ exports, inside }) => {
        const nested = exported(exports, "OsechiProvider");
        for (const [name, value] of [
          ["defaultColorScheme", "dark"],
          ["forceColorScheme", "dark"],
          ["colorSchemeManager", inMemory().manager],
        ] as const) {
          const given = () => inside(() => nested({ [name]: value }));
          expect(given, name).toThrow(name);
          expect(given, name).toThrow("getRootElement");
        }
      },
      status: "holds",
      decision: "Q506",
    },
    {
      id: "OsechiProvider.variables.nearest-scheme",
      says: "light and dark of cssVariablesResolver follow the nearest scheme below the selector, over variables, and nothing is written for the scheme that gives none",
      about: "prop cssVariablesResolver",
      fixture: provider({
        colorSchemeManager: inMemory("dark").manager,
        cssVariablesResolver: () => ({
          variables: { "--spec-both": "1px" },
          light: { "--spec-both": "2px", "--spec-light": "3px" },
          dark: { "--spec-tone": "4px" },
        }),
      }),
      assert: async ({ container }) => {
        await writes("dark", "the scheme");
        const read = (scheme: string, name: string) => {
          const island = document.createElement("div");
          island.setAttribute(schemeAttribute, scheme);
          container.querySelector(`[${schemeRootMark}]`)?.append(island);
          const value = computed(island, name);
          island.remove();
          return value;
        };
        const names = ["--spec-both", "--spec-light", "--spec-tone"];
        expect(
          names.map((name) => read("light", name)),
          "light",
        ).toEqual(["2px", "3px", ""]);
        expect(
          names.map((name) => read("dark", name)),
          "dark",
        ).toEqual(["1px", "", "4px"]);
        expect(
          names.map((name) => computed(schemeRoot(), name)),
          "its own element",
        ).toEqual(["1px", "", "4px"]);
      },
      status: "holds",
      decision: "Q506",
    },
    {
      id: "OsechiProvider.variables.selector",
      says: "cssVariablesSelector names what the theme's properties are written on, and nothing outside it has them",
      about: "prop cssVariablesSelector",
      fixture: provider({
        colorSchemeManager: inMemory().manager,
        cssVariablesSelector: `[${schemeRootMark}]`,
        cssVariablesResolver: () => ({ variables: { "--spec-scoped": "1px" } }),
      }),
      assert: ({ container }) => {
        expect(computed(schemeRoot(), "--spec-scoped"), "the selected element").toBe("1px");
        expect(computed(container, "--spec-scoped"), "the element around it").toBe("");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.variables.off",
      says: "withCssVariables={false} writes no style, and true writes the theme's and the resolver's properties",
      about: "prop withCssVariables",
      fixture: provider({
        colorSchemeManager: inMemory().manager,
        theme: { spacing: { sm: "3px" } },
        cssVariablesResolver: () => ({ variables: { "--spec-off": "1px" } }),
        withCssVariables: false,
      }),
      assert: ({ container, update }) => {
        const found = () => [
          container.querySelectorAll('style[data-osechi-rules="theme"]').length,
          computed(schemeRoot(), "--spec-off"),
          computed(schemeRoot(), "padding-top"),
        ];
        const [, , library] = found();
        expect(library, "the library's own token").not.toBe("3px");
        expect(found(), "off").toEqual([0, "", library]);
        update({ withCssVariables: true });
        expect(found(), "on").toEqual([1, "1px", "3px"]);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.variables.guard",
      says: "a theme value that would end its declaration, open a bracket it does not close or break out of the style is left out, and the ones after it stay",
      about: "prop theme",
      fixture: provider({ colorSchemeManager: inMemory().manager }),
      assert: ({ update }) => {
        const shown = () => computed(schemeRoot(), "padding-top");
        const untouched = shown();
        for (const value of ["3px;color:red", "3px}", "calc(3px", "1url([)", "'3px", "</style>"]) {
          update({ theme: { spacing: { sm: value, md: "7px" } } });
          expect(shown(), value).toBe(untouched);
          expect(computed(schemeRoot(), "margin-top"), `after ${value}`).toBe("7px");
        }
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.theme.function-forms",
      says: "a function form of style below the provider is given its theme",
      about: "prop theme",
      fixture: fixture(
        "OsechiProvider",
        { getRootElement: schemeRootOnceMounted, theme: { primaryColor: "grape" } },
        [
          fixture(
            "Box",
            {
              [schemeRootMark]: "",
              style: (theme: Theme) => ({ "--spec-primary": theme.primaryColor }),
            },
            "Content",
          ),
        ],
      ),
      assert: () => {
        expect(computed(schemeRoot(), "--spec-primary"), "primaryColor").toBe("grape");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.theme.nested",
      says: "a provider inside another gives the outer theme with its own keys over it",
      about: "prop theme",
      fixture: fixture(
        "OsechiProvider",
        {
          getRootElement: schemeRootOnceMounted,
          theme: { primaryColor: "grape", spacing: { sm: "3px", md: "5px" } },
        },
        [
          fixture("OsechiProvider", { theme: { spacing: { sm: "4px" } } }, [
            fixture(
              "Box",
              {
                [schemeRootMark]: "",
                style: (theme: Theme) => ({
                  "--spec-merged": `${theme.primaryColor} ${theme.spacing?.sm} ${theme.spacing?.md}`,
                }),
              },
              "Content",
            ),
          ]),
        ],
      ),
      assert: () => {
        expect(computed(schemeRoot(), "--spec-merged"), "merged").toBe("grape 4px 5px");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.inherit.default",
      says: "a provider inside another given inherit={true} gives the outer theme with its own keys over it, as one given no inherit does",
      about: "prop inherit",
      fixture: insideAThemed({ inherit: true, theme: { spacing: { sm: "4px" } } }),
      assert: () => {
        expect(computed(schemeRoot(), "--spec-merged"), "merged").toBe("grape 4px 5px");
        expect(computed(schemeRoot(), "margin-top"), "the outer md").toBe("5px");
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.inherit.off",
      says: "inherit={false} starts the theme from the defaults, so a function form is given the provider's own keys alone and no outer defaultProps reach a component",
      about: "prop inherit",
      fixture: insideAThemed({ inherit: false, theme: { spacing: { sm: "4px" } } }),
      assert: () => {
        expect(computed(schemeRoot(), "--spec-merged"), "merged").toBe("undefined 4px undefined");
        expect(schemeRoot().dataset.outer, "the outer defaultProps").toBeUndefined();
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.inherit.variables",
      says: "inherit={false} writes the library's tokens under the provider's own selector, with its theme's over them, and the outer theme keeps its own outside it",
      about: "prop inherit",
      fixture: insideAThemed({
        inherit: false,
        cssVariablesSelector: `[${schemeRootMark}]`,
        theme: { spacing: { sm: "4px" } },
      }),
      assert: ({ container }) => {
        const spaces = (element: HTMLElement) =>
          ["padding-top", "margin-top"].map((property) => computed(element, property));
        expect(spaces(schemeRoot()), "its own sm, the library's md").toEqual(["4px", "16px"]);
        const outside = container.querySelector<HTMLElement>("[data-spec-outer]");
        if (outside === null) throw new Error("The outer provider holds no element.");
        expect(spaces(outside), "the outer sm and md").toEqual(["3px", "5px"]);
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.inherit.page-selector",
      says: "inherit={false} under the page's own selectors, :root and :host, writes no library token, so the outer theme's properties stay",
      about: "prop inherit",
      fixture: insideAThemed({ inherit: false }),
      assert: ({ container }) => {
        const styles = container.querySelectorAll('style[data-osechi-rules="theme"]');
        expect(styles, "the outer theme's style alone").toHaveLength(1);
        const spaces = ["padding-top", "margin-top"].map((property) =>
          computed(schemeRoot(), property),
        );
        expect(spaces, "the outer sm and md").toEqual(["3px", "5px"]);
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.inherit.outermost",
      says: "a provider inside no other, given inherit={false} and a selector of its own, writes its theme alone, for there is no outer theme to take back",
      about: "prop inherit",
      fixture: provider({
        colorSchemeManager: inMemory().manager,
        inherit: false,
        cssVariablesSelector: `[${schemeRootMark}]`,
        theme: { spacing: { sm: "3px" } },
      }),
      assert: ({ container, update }) => {
        const written = () =>
          [...container.querySelectorAll('style[data-osechi-rules="theme"]')].map(
            (style) => style.textContent,
          );
        const alone = written();
        update({ inherit: true });
        expect(alone, "one style").toHaveLength(1);
        expect(alone, "what it writes with inherit").toEqual(written());
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.inherit.theme-alone",
      says: "inherit={false} leaves the colour scheme, the nonce and the env of the outer provider passed on",
      about: "prop inherit",
      fixture: insideAThemed({ inherit: false, theme: { fontFamily: "serif" } }),
      assert: async ({ container, exports, inside }) => {
        const { computedColorScheme } = controlsOf({ exports, inside });
        await writes("dark", "the outer element");
        expect(computedColorScheme(), "scheme").toBe("dark");
        const nonces = [
          ...container.querySelectorAll<HTMLStyleElement>('style[data-osechi-rules="theme"]'),
        ].map((style) => style.nonce);
        expect(nonces, "outer, inner").toEqual(["spec-nonce", "spec-nonce"]);
        const createEnv = exported(exports, "createEnv") as () => () => string;
        expect(inside(createEnv)(), "env").toBe("test");
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.theme.no-provider",
      says: "a function form of style outside every provider is given an empty theme",
      about: "prop theme",
      fixture: fixture(
        "Box",
        {
          style: (theme: Theme) => ({
            "--spec-keys": String(Object.keys(theme).length),
          }),
        },
        "Content",
      ),
      assert: ({ root }) => {
        expect(computed(root, "--spec-keys"), "keys").toBe("0");
      },
      status: "holds",
      decision: "Q506",
    },
    {
      id: "OsechiProvider.nonce.styles",
      says: "getStyleNonce is on the provider's style, and a provider inside another given none uses the outer one's",
      about: "prop getStyleNonce",
      fixture: fixture(
        "OsechiProvider",
        {
          getRootElement: schemeRootOnceMounted,
          getStyleNonce: () => "spec-nonce",
          theme: { spacing: { sm: "3px" } },
        },
        [
          fixture("OsechiProvider", { theme: { spacing: { sm: "4px" } } }, [
            fixture("Box", { [schemeRootMark]: "" }, "Content"),
          ]),
        ],
      ),
      assert: ({ container }) => {
        const nonces = [
          ...container.querySelectorAll<HTMLStyleElement>('style[data-osechi-rules="theme"]'),
        ].map((style) => style.nonce);
        expect(nonces, "outer, inner").toEqual(["spec-nonce", "spec-nonce"]);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.env.read",
      says: "createEnv gives the env of the nearest provider that names one",
      about: "export createEnv",
      fixture: fixture("OsechiProvider", { getRootElement: schemeRootOnceMounted }, [
        fixture("OsechiProvider", { env: "test" }, [
          fixture("OsechiProvider", {}, [fixture("Box", { [schemeRootMark]: "" }, "Content")]),
        ]),
      ]),
      assert: ({ exports, inside }) => {
        const createEnv = exported(exports, "createEnv") as () => () => string;
        expect(inside(createEnv)(), "inside").toBe("test");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.children.rendered",
      says: "the provider renders its children and no element of its own around them",
      about: "prop children",
      fixture: provider({ colorSchemeManager: inMemory().manager }),
      assert: ({ container }) => {
        expect(schemeRoot().parentElement, "the parent of its child").toBe(container);
        expect(schemeRoot().textContent, "the child").toBe("Content");
      },
      status: "holds",
    },
  ],
};
