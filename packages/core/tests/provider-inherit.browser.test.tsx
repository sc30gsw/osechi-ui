import { createComponent, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { brandShades as brand } from "#/spec/fixtures.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");

beforeAll(async () => {
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  await loaded;
});

afterAll(() => stylesheet.remove());

const themeSetTokens =
  /^--osechi-(?:color|spacing|radius|font|line-height|shadow|text-wrap|cursor)-/;

function tokensIn(rules: CSSRuleList): string[] {
  return [...rules].flatMap((rule) => {
    if (rule instanceof CSSStyleRule) {
      return [...rule.style].filter((property) => themeSetTokens.test(property));
    }
    return rule instanceof CSSLayerBlockRule ? tokensIn(rule.cssRules) : [];
  });
}

function libraryTokens(): string[] {
  return [...new Set(tokensIn(stylesheet.sheet?.cssRules ?? new CSSStyleSheet().cssRules))];
}

const everyLibraryPalette = Object.fromEntries(
  ["dark", "gray", "red", "blue", "teal"].map((name) => [name, brand]),
);
const themedComponent = "Button";
const outerTheme = {
  spacing: { xs: "1px", sm: "1px", md: "1px", lg: "1px", xl: "1px" },
  radius: { sm: "1px", md: "1px" },
  fontSizes: { sm: "1px", md: "1px" },
  lineHeights: { sm: "1px", md: "1px" },
  shadows: { sm: "0 0 1px red" },
  fontFamily: "serif",
  fontFamilyMonospace: "serif",
  fontWeights: { regular: "1", medium: "1", bold: "1" },
  fontSmoothing: true,
  cursorType: "default",
  disabledOpacity: 0.2,
  headings: {
    fontFamily: "serif",
    fontWeight: "1",
    textWrap: "nowrap",
    sizes: { h1: { fontSize: "1px", lineHeight: "1px", fontWeight: "2" } },
  },
  colors: { ...everyLibraryPalette, brand },
  white: "rgb(1, 2, 3)",
  black: "rgb(4, 5, 6)",
  luminanceThreshold: 0.9,
  primaryColor: "brand",
  primaryShade: { light: 2, dark: 8 },
  defaultRadius: "13px",
  defaultGradient: { from: "red", to: "lime", deg: 90 },
  components: {
    [themedComponent]: {
      defaultProps: { variant: "outline", size: "xl" },
      classes: { root: "outer-class" },
      styles: { root: { "letter-spacing": "3px" } },
    },
  },
} as unknown as Library.OsechiTheme;

type Given = {
  outer?: Library.OsechiTheme;
  inner?: Library.OsechiTheme;
  outerResolver?: Library.OsechiCssVariablesResolver;
  inherit?: () => boolean | undefined;
  scheme?: "light" | "dark" | undefined;
};

const looks: Record<string, Record<string, unknown>> = {
  plain: {},
  coloured: { color: "blue" },
  "on a CSS colour": { color: "#777777" },
  "on white": { color: "white" },
  gradient: { variant: "gradient" },
  "named by the outer theme": { color: "brand" },
};

function nested({ outer = {}, inner = {}, outerResolver, inherit, scheme }: Given) {
  const host = document.createElement("div");
  host.id = "outer";
  if (scheme !== undefined) host.setAttribute("data-osechi-color-scheme", scheme);
  const wrapper = document.createElement("div");
  wrapper.id = "inner";
  const island = document.createElement("div");
  island.setAttribute("data-osechi-color-scheme", "dark");
  host.append(wrapper);
  document.body.append(host);
  const buttons = () =>
    Object.values(looks).map((props) =>
      createComponent(library.Button, { ...props, children: "Save" }),
    );
  const dispose = render(
    () =>
      createComponent(library.OsechiProvider, {
        theme: outer,
        cssVariablesSelector: "#outer",
        ...(outerResolver === undefined ? {} : { cssVariablesResolver: outerResolver }),
        get children() {
          return createComponent(library.OsechiProvider, {
            theme: inner,
            cssVariablesSelector: "#inner",
            get inherit() {
              return inherit?.();
            },
            get children() {
              return [...buttons(), island];
            },
          });
        },
      }),
    wrapper,
  );
  const disposeIsland = render(
    () =>
      createComponent(library.OsechiProvider, {
        theme: outer,
        withCssVariables: false,
        get children() {
          return createComponent(library.OsechiProvider, {
            theme: inner,
            withCssVariables: false,
            get inherit() {
              return inherit?.();
            },
            get children() {
              return buttons();
            },
          });
        },
      }),
    island,
  );
  return {
    host,
    wrapper,
    island,
    [Symbol.dispose]() {
      disposeIsland();
      dispose();
      host.remove();
    },
  };
}

const lookOfAButton = [
  "background-color",
  "background-image",
  "color",
  "border-radius",
  "font-family",
  "font-weight",
  "-webkit-font-smoothing",
  "cursor",
  "font-size",
  "padding-left",
  "letter-spacing",
  "height",
  "--osechic-shade-filled",
  "--osechic-shade-filled-hover",
  "--osechic-shade-contrast",
];

function valueOf(style: CSSStyleDeclaration, property: string): string {
  return style
    .getPropertyValue(property)
    .replaceAll(/\s+/g, " ")
    .replaceAll(" )", ")")
    .replaceAll(", ", ",")
    .trim();
}

function buttonsOf(root: HTMLElement) {
  return [...root.querySelectorAll("button")].map((button) => {
    for (const animation of button.getAnimations()) animation.finish();
    const style = getComputedStyle(button);
    return {
      classes: [...button.classList].sort(),
      variant: button.dataset.variant,
      look: lookOfAButton.map((property) => `${property}: ${valueOf(style, property)}`),
    };
  });
}

function tokensOf(element: HTMLElement) {
  const style = getComputedStyle(element);
  return Object.fromEntries(
    [...libraryTokens(), "--osechi-radius-default", "--osechi-luminance-threshold"].map((token) => [
      token,
      valueOf(style, token),
    ]),
  );
}

function shown({ wrapper, island }: { wrapper: HTMLElement; island: HTMLElement }) {
  return {
    tokens: tokensOf(wrapper),
    islandTokens: tokensOf(island),
    buttons: buttonsOf(wrapper),
  };
}

function shownAlone(given: Given) {
  using mounted = nested(given);
  return shown(mounted);
}

test(
  "a provider given inherit={false} shows its children, and a dark island in them, as the library does without the outer theme, in both schemes",
  { tags: ["rule:provider-inherit-starts-from-defaults"] },
  () => {
    expect(libraryTokens().length).toBeGreaterThan(200);
    for (const scheme of ["light", "dark", undefined] as const) {
      expect(
        shownAlone({ outer: outerTheme, inherit: () => false, scheme }),
        String(scheme),
      ).toEqual(shownAlone({ scheme }));
    }
  },
);

test(
  "a provider given inherit={false} puts its own theme over the defaults, as it does with no outer theme",
  { tags: ["rule:provider-inherit-starts-from-defaults"] },
  () => {
    const inner = {
      spacing: { md: "7px" },
      shadows: { sm: "0 0 2px blue" },
      fontFamily: "monospace",
      defaultRadius: "5px",
      primaryColor: "teal",
      primaryShade: 4,
      black: "rgb(7, 8, 9)",
      luminanceThreshold: 0.1,
      defaultGradient: { from: "grape", to: "blue" },
      colors: { red: brand, ocean: brand },
      components: { [themedComponent]: { defaultProps: { size: "sm" } } },
    } as unknown as Library.OsechiTheme;
    for (const scheme of ["light", "dark"] as const) {
      const reset = shownAlone({ outer: outerTheme, inner, inherit: () => false, scheme });
      expect(reset, scheme).toEqual(shownAlone({ inner, scheme }));
      expect(reset.tokens["--osechi-spacing-md"]).toBe("7px");
      expect(reset.tokens["--osechi-shadow-sm"]).toBe("0 0 2px blue");
    }
  },
);

test("a theme's shadow reaches an element of its own colour scheme inside the provider", () => {
  const { tokens, islandTokens } = shownAlone({
    outer: { shadows: { sm: "0 0 1px red" } },
    scheme: "light",
  });

  expect([tokens["--osechi-shadow-sm"], islandTokens["--osechi-shadow-sm"]]).toEqual([
    "0 0 1px red",
    "0 0 1px red",
  ]);
});

test("a shadow of the app's own name takes the colours of the scheme of the element that reads it", () => {
  using live = nested({
    outer: {
      shadows: { sm: "0 0 1px var(--osechi-color-text)", card: "0 0 1px var(--osechi-color-text)" },
    },
    scheme: "light",
  });
  const shadows = [live.wrapper, live.island].map((element) => {
    const read = getComputedStyle(element);
    return ["sm", "card"].map((name) => read.getPropertyValue(`--osechi-shadow-${name}`));
  });

  expect(shadows.map(([library, own]) => own === library)).toEqual([true, true]);
  expect(shadows[0]).not.toEqual(shadows[1]);
});

test("a scale inside a provider sizes the library's shadows, on the element it selects and on one of its own colour scheme", () => {
  using live = nested({ inner: { scale: 2 }, scheme: "light" });
  const shadowOf = (element: Element) =>
    getComputedStyle(element).getPropertyValue("--osechi-shadow-xs").trim();
  const [outside, inside, island] = [live.host, live.wrapper, live.island].map(shadowOf);

  expect(outside).toContain("0.0625rem * 1");
  expect(inside).toBe(outside?.replaceAll("rem * 1", "rem * 2"));
  expect(island).toContain("rem * 2");
});

test("a scale inside a provider keeps the outer theme's sizes, and leaves the page's own font alone", () => {
  using live = nested({
    outer: { spacing: { md: "5px" }, fontFamily: "serif" },
    inner: { scale: 2 },
  });
  live.host.style.setProperty("--osechi-font-family", "monospace");
  const read = getComputedStyle(live.wrapper);

  expect(read.getPropertyValue("--osechi-spacing-md")).toBe("5px");
  expect(read.getPropertyValue("--osechi-font-family")).toBe("monospace");
});

test.each([
  [
    "a shadow that reads a space",
    { shadows: { card: "0 0 var(--osechi-spacing-md) red" } },
    "--osechi-shadow-card",
  ],
  [
    "a size with a fallback",
    { spacing: { gutter: "calc(var( --osechi-spacing-md , 1rem) * 2)" } },
    "--osechi-spacing-gutter",
  ],
  [
    "a size that reads the default radius",
    { defaultRadius: 16, spacing: { corner: "calc(var(--osechi-radius-default) * 2)" } },
    "--osechi-spacing-corner",
  ],
])("a scale inside a provider sizes %s, under a name of the app's own", (_, outer, token) => {
  const inside = (inner: Library.OsechiTheme) => {
    using live = nested({ outer, inner });
    return getComputedStyle(live.wrapper).getPropertyValue(token);
  };

  expect(inside({ scale: 2 })).toBe(inside({ scale: 2, ...outer }));
  expect(inside({ scale: 2 })).not.toBe(inside({}));
});

test(
  "inherit follows its signal both ways and keeps the children, and undefined inherits as true does",
  { tags: ["rule:provider-inherit-starts-from-defaults"] },
  () => {
    const [withOuter, without] = [shownAlone({ outer: outerTheme }), shownAlone({})];
    const [inherit, setInherit] = createSignal<boolean | undefined>(true, { ownedWrite: true });
    using live = nested({ outer: outerTheme, inherit });
    const first = live.wrapper.querySelector("button");
    expect(withOuter).not.toEqual(without);

    for (const [given, expected] of [
      [true, withOuter],
      [false, without],
      [undefined, withOuter],
      [false, without],
      [true, withOuter],
    ] as const) {
      setInherit(given);
      flush();
      expect(shown(live), String(given)).toEqual(expected);
      expect(live.wrapper.querySelector("button")).toBe(first);
    }
  },
);

test(
  "inherit={false} takes back a library token that an outer cssVariablesResolver writes, except one that is the same in both schemes on a colour-scheme element, and leaves what the resolver adds",
  { tags: ["rule:provider-inherit-starts-from-defaults"] },
  () => {
    const [spacing, text, added] = ["--osechi-spacing-md", "--osechi-color-text", "--added"];
    using mounted = nested({
      outerResolver: () => ({ variables: { [spacing]: "9px", [text]: "red", [added]: "1px" } }),
      inherit: () => false,
      scheme: "light",
    });
    const read = (element: HTMLElement) =>
      [spacing, text, added].map((token) => valueOf(getComputedStyle(element), token));

    expect(read(mounted.host)).toEqual(["9px", "red", "1px"]);
    expect(read(mounted.wrapper)).toEqual(["calc(1rem * 1)", "oklch(0.2103 0.0059 285.89)", "1px"]);
    expect(read(mounted.island)).toEqual(["9px", "oklch(0.9911 0 0)", "1px"]);
  },
);
