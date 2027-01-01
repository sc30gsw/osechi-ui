import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import type * as ColorSchemes from "#/src/color-schemes.ts";
import type * as CreateTheme from "#/src/create-theme.ts";
import type * as ThemePalettes from "#/src/theme-palettes.ts";
import { dist } from "#/tests/built-library.ts";

const { themeStyleSheet } = (await import(join(dist, "create-theme.js"))) as typeof CreateTheme;
const { virtualColor } = (await import(join(dist, "theme-palettes.js"))) as typeof ThemePalettes;
const { colorSchemeRules } = (await import(join(dist, "color-schemes.js"))) as typeof ColorSchemes;

type Options = Partial<Parameters<typeof themeStyleSheet>[1]>;

const selector = "#app";
const everywhere = `:where(${selector})`;
const schemeRoots = `@scope (${selector}){:where(:scope,[data-osechi-color-scheme])`;
const colored = `@scope (${selector}){:where(.osechic:not(.osechic-shade))`;
const ten = (colour: string) => Array.from({ length: 10 }, () => colour);

type Rules = Record<string, Record<string, string>>;

function rulesOf(theme: unknown, options: Options = {}): Rules {
  const text = themeStyleSheet(Object(theme), { selector, ...options }) ?? "";
  const rules: Rules = {};
  for (const [, head = "", body = ""] of text.matchAll(/([^{}]*(?:\{[^{}]*)?)\{([^{}]*)\}\}?/g)) {
    const declarations = body
      .split(";")
      .filter((declaration) => declaration !== "")
      .map((declaration) => {
        const colon = declaration.indexOf(":");
        return [declaration.slice(0, colon), declaration.slice(colon + 1)] as const;
      });
    rules[head] = { ...rules[head], ...Object.fromEntries(declarations) };
  }
  return rules;
}

const inLight = (value: string) => `var(--osechic-in-dark,${value})`;
const inDark = (value: string) => `var(--osechic-in-light,${value})`;

test("a scale on an element writes again there each size that is drawn with it, those a wide page changes too, and nothing that is not", () => {
  const rules = rulesOf({ scale: 2 });
  expect(rules[everywhere]).toMatchObject({
    "--osechi-scale": "2",
    "--osechi-spacing-md": "calc(1rem * var(--osechi-scale))",
  });
  expect(rules[everywhere]).not.toHaveProperty("--osechi-font-family");
  expect(rules[schemeRoots]?.["--osechi-shadow-sm"]).toContain("var(--osechi-scale)");
  expect(rules[schemeRoots]).not.toHaveProperty("--osechi-color-text");
  expect(rules[`@media (min-width: 48rem){${everywhere}`]).toHaveProperty(
    "--osechi-control-height-md",
  );
});

test("a scale on an element writes again there the sizes of the theme that read it, a size that reads another of them included, and not the ones that do not", () => {
  const rules = rulesOf(
    { scale: 2 },
    {
      merged: Object({
        scale: 2,
        spacing: {
          near: "calc(3px * var( --osechi-scale ))",
          far: "calc(2 * var(--osechi-spacing-near))",
          fixed: "7px",
        },
        shadows: { near: "0 0 var(--osechi-spacing-far) red", fixed: "0 0 1px red" },
      }),
    },
  );
  expect(rules[everywhere]).toMatchObject({
    "--osechi-spacing-near": "calc(3px * var( --osechi-scale ))",
    "--osechi-spacing-far": "calc(2 * var(--osechi-spacing-near))",
  });
  expect(rules[everywhere]).not.toHaveProperty("--osechi-spacing-fixed");
  expect(rules[schemeRoots]).toHaveProperty("--osechi-shadow-near");
  expect(rules[schemeRoots]).not.toHaveProperty("--osechi-shadow-fixed");
});

test.each([[":root"], [":host"]])(
  "a scale on the page's %s writes itself alone, because every size there reads it already",
  (page) => {
    expect(rulesOf({ scale: 2 }, { selector: page })).toEqual({
      [`:where(${page})`]: { "--osechi-scale": "2" },
    });
  },
);

test("a provider that leaves the theme around it writes every token of the library again, and one on the page writes none", () => {
  const rules = rulesOf({}, { resetsOuterTheme: true });
  expect(rules[everywhere]).toMatchObject({
    "--osechi-scale": "1",
    "--osechi-luminance-threshold": "initial",
  });
  expect(rules[schemeRoots]).toMatchObject({
    "--osechi-color-primary-6": "var(--osechi-color-blue-6)",
    "--osechi-color-white": "initial",
  });
  expect(rules[schemeRoots]?.["--osechic-muted-on-press"]).toContain("--osechi-color-muted");
  expect(rules[colored]).toEqual({
    "--osechic-shade-filled": "var(--osechic-shade-6)",
    "--osechic-shade-filled-hover": "var(--osechic-shade-7)",
  });
  expect(rules[`@media (min-width: 48rem){${everywhere}`]).toBeDefined();
  expect(rulesOf({})).toEqual({});
  expect(rulesOf({}, { resetsOuterTheme: true, selector: ":root" })).toEqual({});
});

test("a theme that writes nothing, or whose element cannot be written in a rule, has no style sheet", () => {
  expect(themeStyleSheet({}, { selector })).toBeUndefined();
  expect(themeStyleSheet({ scale: 2 }, { selector: "#app{}" })).toBeUndefined();
});

test.each([
  ["3", 3, "var(--osechic-shade-3)", "var(--osechic-shade-4)"],
  ["9, which hovers a shade lighter", 9, "var(--osechic-shade-9)", "var(--osechic-shade-8)"],
  [
    "one for each scheme",
    { light: 3, dark: 9 },
    `${inLight("var(--osechic-shade-3)")} ${inDark("var(--osechic-shade-9)")}`,
    `${inLight("var(--osechic-shade-4)")} ${inDark("var(--osechic-shade-8)")}`,
  ],
])(
  "a primaryShade of %s paints every palette but the monochrome",
  (_, primaryShade, filled, hover) => {
    const rules = rulesOf({ primaryShade });
    const given = { "--osechic-shade-filled": filled, "--osechic-shade-filled-hover": hover };
    expect(rules[colored]).toEqual(given);
    expect(rules[colored.replace("osechic:", "osechic-primary:")]).toEqual(given);
    expect(rules[colored.replace("osechic:", "osechic-monochrome:")]).toEqual({
      "--osechic-shade-filled": "var(--osechic-shade-6)",
      "--osechic-shade-filled-hover": "var(--osechic-shade-7)",
    });
    expect(rules[schemeRoots]?.["--osechi-color-monochrome-contrast"]).toBe(
      "var(--osechic-in-dark,var(--osechi-color-white,#fff)) var(--osechic-in-light,var(--osechi-color-black,#000))",
    );
    expect(rules[schemeRoots]?.["--osechi-color-red-contrast"]).toContain(
      "--osechi-luminance-threshold",
    );
  },
);

test.each([
  ["light", virtualColor({ name: "dim", light: "monochrome", dark: "red" }), 6, 3],
  ["dark", virtualColor({ name: "dim", light: "red", dark: "monochrome" }), 3, 6],
])(
  "a virtual colour that is the monochrome in the %s scheme keeps its shade 6 there, and takes the theme's primaryShade in the other",
  (_, dim, light, dark) => {
    const merged = Object({ primaryShade: 3, colors: { dim } });
    const rule = rulesOf({ primaryShade: 3 }, { merged })[
      colored.replace("osechic:", "osechic-dim:")
    ];
    expect(rule?.["--osechic-shade-filled"]).toBe(
      `${inLight(`var(--osechic-shade-${light})`)} ${inDark(`var(--osechic-shade-${dark})`)}`,
    );
  },
);

test("a theme's white or black draws the monochrome again with it, its clear shades mixed with the page and its solid ones not", () => {
  const roots = rulesOf({ white: "#eee" })[schemeRoots];
  expect(roots).toMatchObject({
    "--osechi-color-white": "#eee",
    "--osechi-color-monochrome-6": `${inLight("var(--osechi-color-black,#000)")} ${inDark("var(--osechi-color-white,#fff)")}`,
    "--osechi-color-monochrome-contrast": `${inLight("var(--osechi-color-white,#fff)")} ${inDark("var(--osechi-color-black,#000)")}`,
  });
  expect(roots?.["--osechi-color-monochrome-0"]).toMatch(
    /color-mix\(in srgb,.* 8%,var\(--osechi-color-body\)\).* 12%,var\(--osechi-color-body\)/,
  );
  expect(roots).not.toHaveProperty("--osechi-color-primary-6");
  expect(
    rulesOf({ white: "#eee" }, { merged: { primaryColor: "monochrome" } })[schemeRoots],
  ).toHaveProperty("--osechi-color-primary-6", "var(--osechi-color-monochrome-6)");
});

test("a theme that changes the palette the primary is, points the primary at it again, and one that changes another does not", () => {
  const merged = Object({ primaryColor: "red", colors: { red: ten("#111"), brand: ten("#222") } });
  const primary = "--osechi-color-primary-6";
  expect(rulesOf({ colors: { red: ten("#111") } }, { merged })[schemeRoots]).toHaveProperty(
    primary,
    "var(--osechi-color-red-6)",
  );
  expect(rulesOf({ colors: { brand: ten("#222") } }, { merged })[schemeRoots]).not.toHaveProperty(
    primary,
  );
});

test.each<
  [string, { primaryColor?: string; colors?: Readonly<Record<string, string[]>> }, boolean]
>([
  ["names another primary", { primaryColor: "grape" }, true],
  ["changes the palette the primary is", { colors: { red: ten("#111") } }, true],
  ["changes another palette", { colors: { brand: ten("#222") } }, false],
])("a theme that %s draws a virtual colour over the primary again: %j", (_, theme, isWritten) => {
  const dim = virtualColor({ name: "dim", light: "primary", dark: "lime" });
  const merged = Object({ primaryColor: "red", ...theme, colors: { dim, ...theme.colors } });
  const roots = rulesOf(theme, { merged })[schemeRoots] ?? {};
  expect("--osechi-color-dim-6" in roots).toBe(isWritten);
});

test("a theme's own monochrome takes the text that is read on its shades, as any other palette", () => {
  const dark = ten("#111");
  const roots = rulesOf({ colors: { monochrome: dark, brand: dark } })[schemeRoots] ?? {};
  expect(roots["--osechi-color-brand-contrast"]).toBeDefined();
  expect(roots["--osechi-color-monochrome-contrast"]).toBe(roots["--osechi-color-brand-contrast"]);
});

test.each([
  ["a size of the scale it is", { radius: { md: "3px" } }, { defaultRadius: "md" }, true],
  ["another size of the scale", { radius: { xs: "3px" } }, { defaultRadius: "md" }, false],
  [
    "a size under a length it is not a name of",
    { radius: { md: "3px" } },
    { defaultRadius: 4 },
    false,
  ],
  ["itself", { defaultRadius: "md" }, { defaultRadius: "md" }, true],
  ["what cannot be written", { defaultRadius: "a;b" }, { defaultRadius: "a;b" }, false],
])(
  "a theme that gives the default radius %s writes the default: %j",
  (_, theme, outer, isWritten) => {
    const rules = rulesOf(theme, { merged: Object({ ...outer, ...theme }) });
    expect("--osechi-radius-default" in (rules[everywhere] ?? {})).toBe(isWritten);
  },
);

test.each([
  ["a gradient", { defaultGradient: { from: "red", to: "lime" } }, true],
  ["a primary colour", { primaryColor: "grape" }, true],
  ["a spacing", { spacing: { md: "3px" } }, false],
])("a theme that gives %s writes the default gradient: %j", (_, theme, isWritten) => {
  const merged = Object({ defaultGradient: { from: "red", to: "lime" }, ...theme });
  const written = JSON.stringify(rulesOf(theme, { merged }));
  expect(written.includes("gradient")).toBe(isWritten);
});

test.each([
  ["--osechi-color-text:red;", true],
  ["--osechi-color-muted:red;", true],
  ["--x:var(--osechi-color-text:);", false],
])(
  "an app's own variable %s mixes the colour of muted text under a press again: %j",
  (own, mixes) => {
    const roots = rulesOf({}, { resolved: ["--y:1;", own] })[schemeRoots];
    expect(roots).toHaveProperty("--y", "1");
    expect("--osechic-muted-on-press" in (roots ?? {})).toBe(mixes);
  },
);

test("the library's rules give each scheme its tokens under its name and under the system's choice, and hide what the scheme hides", () => {
  const light =
    "--sx-light-hidden:none;--sx-dark-hidden:initial;--osechic-in-light:;--osechic-in-dark:initial";
  const dark =
    "--sx-light-hidden:initial;--sx-dark-hidden:none;--osechic-in-light:initial;--osechic-in-dark:";
  const rules = colorSchemeRules({ light: [["--a", "1"]], dark: [["--a", "2"]] }).split("\n");
  expect(rules.slice(0, 8)).toEqual([
    `:root{${light}}`,
    '[data-osechi-color-scheme="light"]{color-scheme:light}',
    '[data-osechi-color-scheme="dark"]{color-scheme:dark}',
    '[data-osechi-color-scheme="auto"]{color-scheme:light dark}',
    `[data-osechi-color-scheme="light"]{--a:1;${light}}`,
    `@media (prefers-color-scheme: light){[data-osechi-color-scheme="auto"]{--a:1;${light}}}`,
    `[data-osechi-color-scheme="dark"]{--a:2;${dark}}`,
    `@media (prefers-color-scheme: dark){[data-osechi-color-scheme="auto"]{--a:2;${dark}}}`,
  ]);
});
