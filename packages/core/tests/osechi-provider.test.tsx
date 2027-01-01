import { join } from "node:path";
import { createComponent, renderToString } from "@solidjs/web";
import * as fc from "fast-check";
import postcss from "postcss";
import { expect, test, vi } from "vite-plus/test";
import { tokenValues } from "../../../scripts/tokens";
import {
  isLibraryClass,
  isPalette,
  monochromePalette,
  monochromeValue,
  paletteClass,
  palettes,
  paletteToken,
  primaryName,
  primaryPalette,
  type Shade,
  shades,
} from "#/src/color-table.ts";
import { colorSchemeAttribute } from "#/src/color-schemes.ts";
import type * as CreateTheme from "#/src/create-theme.ts";
import { libraryStyleMark } from "#/src/style-prop-table.ts";
import { dist, library, themeScalesModule } from "#/tests/built-library.ts";
import { inRem } from "#/tests/in-rem.ts";
import { elementsOf, valuesOf } from "#/tests/markup.ts";
import { rulesThatStyleThePage } from "#/tests/page-rules.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const { scaleOfThemeKey } = themeScalesModule;
const { themeTokens } = (await import(join(dist, "create-theme.js"))) as typeof CreateTheme;

const generatedRuns = 300;
const tokens = Object.keys(tokenValues());
const themeKeys = Object.keys(scaleOfThemeKey);
const sizes = [
  ...new Set(tokens.map((token) => token.split("-").at(-1) ?? "")),
  "xxl",
  "two words",
  "a:b",
  "toString",
  "__proto__",
];
const refusedValues = [
  "",
  " ",
  "1rem;color:red",
  "1rem}",
  "{",
  "</style><b>",
  "a<b",
  "1rem !important",
  "calc(1rem",
  "a)",
  "(]",
  "'open",
  "a /* b",
  "a\\b",
  '"a\\"b"',
  "u\\72l(x)",
  "a/*b*/c",
  '"a;b"',
  "'a}b'",
  'url(a"b)")',
  "url(a(b))",
  "url(a b)",
  "url(a\u0001b)",
  "url(x",
  "\0url(a[b)",
  "x\0url([)",
  "1url([)",
];
const refusedSelectors = ["", " ", "a{", "b}", ":root;", "<x>", ":not(.a", "[data-x"];
const writable = fc.oneof(
  fc.stringMatching(/^[a-z0-9.%]{1,12}$/),
  fc.constantFrom(
    "calc(1rem + 2px)",
    "var(--gap)",
    '"Inter", sans-serif',
    "'a (b' 1rem",
    "a & b",
    "> x",
    "[a] 1rem",
    "'a'",
    "url(x)",
    "URL(x)",
    "url( a.png )",
    "url(a[b)",
    'myurl(a"b)")',
    '#url(a"b)")',
  ),
);
const value = fc.oneof(
  writable,
  fc.constantFrom(...refusedValues),
  fc.constant(null),
  fc.constant(undefined),
);
const scaleTheme = fc.dictionary(
  fc.constantFrom(...themeKeys, "colors", "other"),
  fc.oneof(
    { weight: 6, arbitrary: fc.dictionary(fc.constantFrom(...sizes), value, { maxKeys: 4 }) },
    fc.constantFrom(undefined, null),
  ),
  { maxKeys: 5 },
);
const fontTheme = fc.record(
  {
    fontFamily: value,
    fontFamilyMonospace: value,
    headings: fc.oneof(
      fc.record(
        {
          fontFamily: value,
          fontWeight: value,
          textWrap: value,
          sizes: fc.oneof(
            fc.dictionary(
              fc.constantFrom("h1", "h2", "h6", "h7", "md"),
              fc.oneof(
                fc.record(
                  { fontSize: value, lineHeight: value, fontWeight: value },
                  { requiredKeys: [] },
                ),
                value,
              ),
              { maxKeys: 3 },
            ),
            value,
          ),
        },
        { requiredKeys: [] },
      ),
      value,
      fc.constant({ fontFamily: { fontFamily: "serif" } }),
    ),
  },
  { requiredKeys: [] },
);
const weightTheme = fc.record(
  {
    fontWeights: fc.oneof(
      fc.record({ regular: value, medium: value, bold: value, h1: value }, { requiredKeys: [] }),
      value,
    ),
    cursorType: value,
    disabledOpacity: fc.oneof(fc.double(), value),
    fontSmoothing: fc.constantFrom(true, false, null, "antialiased"),
  },
  { requiredKeys: [] },
);
const radiusTheme = fc.record(
  {
    defaultRadius: fc.oneof(
      value,
      fc.constantFrom(...sizes),
      fc.integer({ min: -64, max: 64 }),
      fc.constantFrom(Number.NaN, Number.POSITIVE_INFINITY, true, { xs: "1rem" }),
    ),
  },
  { requiredKeys: [] },
);
const thresholdTheme = fc.record(
  {
    luminanceThreshold: fc.oneof(
      fc.double(),
      fc.constantFrom(0, 0.5, 1, "0.5", null, true, { light: 0.5 }),
    ),
  },
  { requiredKeys: [] },
);
const theme = fc
  .tuple(scaleTheme, fontTheme, weightTheme, radiusTheme, thresholdTheme)
  .map(([scales, fonts, weights, radius, threshold]): Record<string, unknown> => ({
    ...scales,
    ...fonts,
    ...weights,
    ...radius,
    ...threshold,
  }));
const selector = fc.oneof(
  fc.constantFrom(":root", ".app", "[data-theme]", "#page > main"),
  fc.constantFrom(...refusedSelectors),
);
const nonce = fc.option(fc.stringMatching(/^[A-Za-z0-9+/]{1,24}={0,2}$/), { nil: undefined });

type Drawn = {
  theme: Record<string, unknown>;
  selector: string;
  nonce: string | undefined;
  withCssVariables: boolean | undefined;
};

function isThemeKey(key: string): key is keyof typeof scaleOfThemeKey {
  return Object.hasOwn(scaleOfThemeKey, key);
}

function isSizeName(size: string): boolean {
  return /^[\w-]+$/.test(size);
}

function isWritten(declared: unknown): declared is string {
  return typeof declared === "string" && !refusedValues.includes(declared);
}

function valueAtPath(given: Record<string, unknown>, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (value, key) =>
        typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined,
      given,
    );
}

function tokenDeclarations(given: Record<string, unknown>): string[] {
  return themeTokens.flatMap(({ path, token }) => {
    const own = valueAtPath(given, path);
    if (path === "disabledOpacity") {
      return typeof own === "number" && Number.isFinite(own) ? [`${token}:${own}`] : [];
    }
    const declared =
      path === "headings.fontFamily" && !isWritten(own) ? valueAtPath(given, "fontFamily") : own;
    return isWritten(declared) ? [`${token}:${declared}`] : [];
  });
}

const shadowToken = "--osechi-shadow-";

function expectedRules(drawn: Pick<Drawn, "theme" | "selector">): WrittenRule[] {
  const [perScheme, everyScheme] = [true, false].map((ofShadows) =>
    expectedDeclarations(drawn).filter(
      (declaration) => declaration.startsWith(shadowToken) === ofShadows,
    ),
  );
  const rules: WrittenRule[] = [
    ["", `:where(${drawn.selector})`, everyScheme],
    [`@scope (${drawn.selector})`, `:where(:scope,[${colorSchemeAttribute}])`, perScheme],
  ];
  return rules.filter(([, , declarations]) => declarations.length > 0);
}

function expectedDeclarations({ theme: given }: Pick<Drawn, "theme">): string[] {
  const scales = Object.entries(given).flatMap(([key, written]) =>
    isThemeKey(key) && typeof written === "object" && written !== null
      ? Object.entries(written).flatMap(([size, declared]) => {
          const token = `--osechi-${scaleOfThemeKey[key]}-${size}`;
          return isWritten(declared) && isSizeName(size) ? [`${token}:${declared}`] : [];
        })
      : [],
  );
  return [
    ...scales,
    ...tokenDeclarations(given),
    ...smoothingDeclarations(given.fontSmoothing),
    ...defaultRadiusDeclarations(given),
    ...thresholdDeclarations(given.luminanceThreshold),
  ];
}

function smoothingDeclarations(given: unknown): string[] {
  if (typeof given !== "boolean") return [];
  return given
    ? ["--osechi-font-smoothing-webkit:antialiased", "--osechi-font-smoothing-mac:grayscale"]
    : ["--osechi-font-smoothing-webkit:auto", "--osechi-font-smoothing-mac:auto"];
}

function thresholdDeclarations(given: unknown): string[] {
  return typeof given === "number" && Number.isFinite(given)
    ? [`--osechi-luminance-threshold:${given}`]
    : [];
}

function namesARadius(name: string, radius: unknown): boolean {
  if (tokens.includes(`--osechi-radius-${name}`)) return true;
  if (typeof radius !== "object" || radius === null || !isSizeName(name)) return false;
  return isWritten(Object.getOwnPropertyDescriptor(radius, name)?.value);
}

function defaultRadiusDeclarations({
  defaultRadius: given,
  radius,
}: Record<string, unknown>): string[] {
  const property = "--osechi-radius-default";
  if (typeof radius === "object" && radius !== null) {
    if (isWritten(Object.getOwnPropertyDescriptor(radius, "default")?.value)) return [];
  }
  if (typeof given === "string" && namesARadius(given, radius)) {
    return [`${property}:var(--osechi-radius-${given})`];
  }
  const bareNumber = typeof given === "string" && given.trim() !== "" ? Number(given) : given;
  if (typeof bareNumber === "number" && Number.isFinite(bareNumber)) {
    return [`${property}:${bareNumber === 0 ? "0rem" : inRem(bareNumber / 16)}`];
  }
  return isWritten(given) ? [`${property}:${given}`] : [];
}

function render(drawn: Drawn): string {
  return renderToString(() =>
    createComponent(library.OsechiProvider, {
      theme: drawn.theme,
      cssVariablesSelector: drawn.selector,
      getStyleNonce: () => drawn.nonce,
      withCssVariables: drawn.withCssVariables,
      get children() {
        return createComponent(library.Button, { children: "Inside" });
      },
    }),
  );
}

function styleOf(html: string): string | undefined {
  return /<style[^>]*>([^<]*)<\/style>/.exec(html)?.[1];
}

test("createTheme gives back the theme it is given", () => {
  const given = { spacing: { md: "1rem" } };

  expect(library.createTheme(given)).toBe(given);
});

test("on the server, the provider writes its theme as one marked style with the nonce it is given, outside every cascade layer, for generated themes, selectors and nonces", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.record({
        theme,
        selector,
        nonce,
        withCssVariables: fc.constantFrom(true, false, undefined),
      }),
      (drawn) => {
        const html = render(drawn);
        const declarations = expectedDeclarations(drawn);
        const written =
          drawn.withCssVariables !== false &&
          declarations.length > 0 &&
          !refusedSelectors.includes(drawn.selector);
        const styles = elementsOf(html).filter(({ tag }) => tag === "style");

        expect(html).toMatch(/>Inside<.*<\/button>/);
        expect(styles).toHaveLength(written ? 1 : 0);
        if (!written) return;
        const [style] = styles;
        expect(valuesOf(style, "nonce")).toEqual(drawn.nonce === undefined ? [] : [drawn.nonce]);
        expect(valuesOf(style, libraryStyleMark)).toHaveLength(1);
        expect(writtenRules(styleOf(html))).toEqual(expectedRules(drawn));
      },
    ),
    {
      numRuns: generatedRuns,
      examples: [
        [
          {
            theme: { radius: { default: "8px" }, defaultRadius: 0 },
            selector: ":root",
            nonce: undefined,
            withCssVariables: true,
          },
        ],
        [
          {
            theme: { radius: { "1": "." }, defaultRadius: "1" },
            selector: ":root",
            nonce: undefined,
            withCssVariables: true,
          },
        ],
      ],
    },
  );
});

test(
  "given no cssVariablesSelector, the provider writes its theme under a selector whose subject names no element type, so it styles no <html> or <body> by name, for generated themes",
  { tags: ["rule:library-styles-page-own"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(theme, (given) => {
        const css = styleOf(
          renderToString(() => createComponent(library.OsechiProvider, { theme: given })),
        );
        const rules: postcss.Rule[] = [];
        const written = postcss.parse(css ?? "");
        written.walkRules((rule) => {
          rules.push(rule);
        });

        expect(rules).toHaveLength(expectedRules({ theme: given, selector: ":root" }).length);
        expect(rulesThatStyleThePage(written)).toEqual([]);
      }),
      { numRuns: generatedRuns },
    );
  },
);

test.each([
  ["no getStyleNonce", {}],
  ["a getStyleNonce that gives undefined", { getStyleNonce: () => undefined }],
  ['a getStyleNonce that gives ""', { getStyleNonce: () => "" }],
  ['a getStyleNonce that gives " "', { getStyleNonce: () => " " }],
  ["a getStyleNonce that gives null", { getStyleNonce: () => null }],
])(
  "a provider given %s gives its theme style the nonce of the provider around it",
  (_, own: { getStyleNonce?: () => string | null | undefined }) => {
    const html = renderToString(() =>
      createComponent(library.OsechiProvider, {
        getStyleNonce: () => "outer",
        get children() {
          return createComponent(library.OsechiProvider, {
            ...own,
            theme: { spacing: { md: "1rem" } },
            cssVariablesSelector: ".inner",
          });
        },
      }),
    );

    expect(
      elementsOf(html)
        .filter(({ tag }) => tag === "style")
        .map((style) => valuesOf(style, "nonce")),
    ).toEqual([["outer"]]);
  },
);

test(
  "a theme's primaryColor writes every shade of the primary's alias from that palette, at no specificity in a scope rooted at the selector, on the root and on every element with a colour scheme inside it, so the nearest provider wins, and nothing for a value that names no palette or names the primary itself",
  { tags: ["rule:osechiprovider-writes-generated"] },
  async (context) => {
    const named = [...palettes, primaryName];
    await assertProperty(
      context,
      fc.property(
        fc.constantFrom(...named, "red.6", "#f00", "toString", "__proto__", "", "1rem;color:red"),
        fc.constantFrom(":root", ".app", "[data-theme]", "#page > main"),
        (primaryColor, selector) => {
          const written: CreateTheme.OsechiTheme = {};
          Reflect.set(written, "primaryColor", primaryColor);
          const css = styleOf(
            renderToString(() =>
              createComponent(library.OsechiProvider, {
                theme: written,
                cssVariablesSelector: selector,
              }),
            ),
          );
          if (!isPalette(primaryColor) || primaryColor === primaryName) {
            expect(css).toBeUndefined();
            return;
          }
          const rules: [scope: string, selector: string, declarations: string[]][] = [];
          postcss.parse(css ?? "").walkRules((rule) => {
            rules.push([
              rule.parent?.type === "atrule" ? `@${rule.parent.name} ${rule.parent.params}` : "",
              rule.selector,
              rule.nodes.map((node) => (node.type === "decl" ? `${node.prop}:${node.value}` : "")),
            ]);
          });

          expect(rules).toEqual([
            [
              `@scope (${selector})`,
              `:where(:scope,[${colorSchemeAttribute}])`,
              shades.map(
                (shade) =>
                  `${paletteToken(primaryName, shade)}:var(${paletteToken(primaryColor, shade)})`,
              ),
            ],
          ]);
        },
      ),
      { numRuns: generatedRuns },
    );
  },
);

type WrittenRule = [scope: string, selector: string, declarations: string[]];

function writtenRules(css: string | undefined): WrittenRule[] {
  const rules: WrittenRule[] = [];
  postcss.parse(css ?? "").walkRules((rule) => {
    rules.push([
      rule.parent?.type === "atrule" ? `@${rule.parent.name} ${rule.parent.params}` : "",
      rule.selector,
      rule.nodes.map((node) => (node.type === "decl" ? `${node.prop}:${node.value}` : "")),
    ]);
  });
  return rules;
}

const themedSelector = fc.constantFrom(":root", ".app", "[data-theme]", "#page > main");

test(
  "a theme's white and black write their tokens, and the shades of monochrome that follow them, at no specificity in a scope rooted at the selector, on the root and on every element with a colour scheme inside it, and nothing for a value that isWritable refuses, for generated values",
  { tags: ["rule:osechiprovider-writes-generated"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(value, value, themedSelector, (white, black, selector) => {
        const css = styleOf(
          renderToString(() =>
            createComponent(library.OsechiProvider, {
              theme: { white, black } as CreateTheme.OsechiTheme,
              cssVariablesSelector: selector,
            }),
          ),
        );
        const declarations = (
          [
            ["--osechi-color-white", white],
            ["--osechi-color-black", black],
          ] as const
        ).flatMap(([token, given]) => (isWritten(given) ? [`${token}:${given}`] : []));
        if (declarations.length === 0) {
          expect(css).toBeUndefined();
          return;
        }
        expect(writtenRules(css)).toEqual([
          [
            `@scope (${selector})`,
            `:where(:scope,[${colorSchemeAttribute}])`,
            [
              ...declarations,
              ...shades.map(
                (shade) => `${paletteToken(monochromePalette, shade)}:${monochromeValue(shade)}`,
              ),
            ],
          ],
        ]);
      }),
      { numRuns: generatedRuns },
    );
  },
);

const elevenShades = [
  "a",
  "a",
  "a",
  "calc(1rem + 2px)",
  "calc(1rem + 2px)",
  "%",
  "calc(1rem + 2px)",
  "calc(1rem + 2px)",
  "calc(1rem + 2px)",
  "0",
  "calc(1rem + 2px)",
];

test(
  "a theme's colors writes every shade of a palette of ten or more writable colours as its tokens, and its contrast, in a scope rooted at the selector, after a pointer of the primary for each when it replaces the palette the primary points at, and nothing for a palette with a shade isWritable refuses, fewer than ten shades, or a name that is primary, no identifier, a CSS colour keyword of no library palette or one whose class is the library's own, for generated palettes",
  { tags: ["rule:osechiprovider-writes-generated", "rule:theme-colour-keys"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(
        fc.constantFrom(
          "brand",
          "ocean-2",
          "blue",
          primaryName,
          "salmon",
          "2x",
          "a b",
          "__proto__",
          "shade",
          "custom",
          "white-text",
        ),
        fc.array(fc.oneof(writable, fc.constantFrom(...refusedValues)), {
          minLength: 8,
          maxLength: 12,
        }),
        themedSelector,
        (name, given, selector) => {
          const colors = Object.defineProperty({}, name, { value: given, enumerable: true });
          const css = styleOf(
            renderToString(() =>
              createComponent(library.OsechiProvider, {
                theme: { colors } as CreateTheme.OsechiTheme,
                cssVariablesSelector: selector,
              }),
            ),
          );
          const named =
            /^[a-z][\w-]*$/i.test(name) &&
            name !== primaryName &&
            name !== "salmon" &&
            !isLibraryClass(paletteClass(name));
          if (!named || given.length < 10 || !given.every(isWritten)) {
            expect(css).toBeUndefined();
            return;
          }
          const [scheme] = writtenRules(css);
          expect(scheme?.slice(0, 2)).toEqual([
            `@scope (${selector})`,
            `:where(:scope,[${colorSchemeAttribute}])`,
          ]);
          const numbered = given.map((_, shade) => `${shade}` as const);
          const pointers =
            name === primaryPalette
              ? [...shades, ...numbered.slice(10)].map((shade) =>
                  [paletteToken(primaryName, shade), `var(${paletteToken(name, shade)})`].join(":"),
                )
              : [];
          const written = scheme?.[2] ?? [];
          expect(written.slice(0, -1)).toEqual([
            ...pointers,
            ...numbered.map((shade, index) => `${paletteToken(name, shade)}:${given[index]}`),
          ]);
          expect(written.at(-1)).toMatch(new RegExp(`^${paletteToken(name, "contrast")}:.`));
        },
      ),
      {
        numRuns: generatedRuns,
        examples: [
          ["brand", elevenShades, ":root"],
          [primaryPalette, elevenShades, ":root"],
        ],
      },
    );
  },
);

const hexShades = fc.array(fc.stringMatching(/^#[0-9a-f]{6}$/), { minLength: 10, maxLength: 10 });

const nestedDraw = fc.record({
  outerName: fc.constantFrom("brand", "teal"),
  outerShades: hexShades,
  outerAccent: fc.boolean(),
  primaryShade: fc.constantFrom(undefined, 4, { light: 2, dark: 8 }),
  innerName: fc.constantFrom("ocean", "teal", "blue", "brand", "shade", "white-text"),
  innerShades: fc.option(hexShades, { nil: undefined }),
  contrastKey: fc.constantFrom(undefined, "black", "luminanceThreshold"),
  innerPrimaryShade: fc.constantFrom(undefined, 6, { light: 3, dark: 6 }),
});

type NestedDraw = typeof nestedDraw extends fc.Arbitrary<infer Drawn> ? Drawn : never;

function nestedThemesOf(drawn: NestedDraw) {
  const accent = library.virtualColor({ name: "accent", light: "teal", dark: "grape" });
  const outer = {
    colors: { [drawn.outerName]: drawn.outerShades, ...(drawn.outerAccent ? { accent } : {}) },
    primaryShade: drawn.primaryShade,
  } as CreateTheme.OsechiTheme;
  const innerPalette =
    drawn.innerShades ??
    library.virtualColor({ name: drawn.innerName, light: drawn.outerName, dark: "grape" });
  const inner = {
    colors: { [drawn.innerName]: innerPalette },
    ...(drawn.contrastKey === "black" ? { black: "#111111" } : {}),
    ...(drawn.contrastKey === "luminanceThreshold" ? { luminanceThreshold: 0.5 } : {}),
    ...(drawn.innerPrimaryShade === undefined ? {} : { primaryShade: drawn.innerPrimaryShade }),
  } as CreateTheme.OsechiTheme;
  return { outer, inner };
}

function innerRulesOf(
  outer: CreateTheme.OsechiTheme,
  inner: CreateTheme.OsechiTheme,
): WrittenRule[] {
  const html = renderToString(() =>
    createComponent(library.OsechiProvider, {
      theme: outer,
      get children() {
        return createComponent(library.OsechiProvider, {
          theme: inner,
          cssVariablesSelector: ".inner",
        });
      },
    }),
  );
  return [...html.matchAll(/<style[^>]*>([^<]*)<\/style>/g)]
    .flatMap(([, css]) => writtenRules(css))
    .filter(([scope]) => scope === "@scope (.inner)");
}

function declaresToken(declared: readonly string[], name: string, shade: Shade): boolean {
  return declared.some((declaration) => declaration.startsWith(`${paletteToken(name, shade)}:`));
}

function filledShadeOf(rules: readonly WrittenRule[], name: string): string | undefined {
  return rules
    .filter(([, selector]) => selector.includes(`.${paletteClass(name)}`))
    .flatMap(([, , declarations]) => declarations)
    .find((declaration) => declaration.startsWith("--osechic-shade-filled:"));
}

function mergedShadeOf(drawn: NestedDraw) {
  return drawn.innerPrimaryShade ?? drawn.primaryShade;
}

function rewritesText(drawn: NestedDraw): boolean {
  return drawn.contrastKey !== undefined || drawn.innerPrimaryShade !== undefined;
}

function expectedFilledShade(drawn: NestedDraw): RegExp | undefined {
  if (isPalette(drawn.innerName) && mergedShadeOf(drawn) === undefined) {
    return undefined;
  }
  const shade = mergedShadeOf(drawn) ?? 6;
  if (typeof shade === "number") {
    return new RegExp(`^--osechic-shade-filled:var\\(--osechic-shade-${shade}\\)$`);
  }
  const [light, dark] = [shade.light, shade.dark].map((each) => `--osechic-shade-${each}\\)`);
  return new RegExp(`${light}.*${dark}|${dark}.*${light}`);
}

function expectInnerRules(drawn: NestedDraw, rules: readonly WrittenRule[]): void {
  const declared = rules.flatMap(([, , declarations]) => declarations);
  const first = declared.find((declaration) =>
    declaration.startsWith(`${paletteToken(drawn.innerName, "0")}:`),
  );
  expect(first, "its shade 0").toContain(
    drawn.innerShades?.[0] ?? `var(${paletteToken(drawn.outerName, "0")})`,
  );
  const libraryText = rewritesText(drawn) && mergedShadeOf(drawn) !== undefined;
  expect(
    declared.includes(
      `${paletteToken(primaryName, "0")}:var(${paletteToken(primaryPalette, "0")})`,
    ),
    "the primary's pointers",
  ).toBe(drawn.innerName === primaryPalette || libraryText);
  expect(declaresToken(declared, "accent", "0"), "the outer virtual colour").toBe(
    drawn.outerAccent && (drawn.innerName === "teal" || rewritesText(drawn)),
  );
  expect(declaresToken(declared, drawn.outerName, "contrast"), "the outer palette's text").toBe(
    drawn.innerName === drawn.outerName || rewritesText(drawn),
  );
  expect(declaresToken(declared, "red", "contrast"), "a library palette's text").toBe(libraryText);
  expect(declaresToken(declared, "red", "0"), "a library palette's shade").toBe(false);
  for (const text of declared.filter((each) => each.startsWith("--osechic-shade-contrast:"))) {
    expect(text, "the text of a palette's class").toMatch(
      /^--osechic-shade-contrast:var\(--osechi-color-[\w-]+-contrast\)$/,
    );
  }
  const filled = filledShadeOf(rules, drawn.innerName);
  const expected = expectedFilledShade(drawn);
  if (expected === undefined) {
    expect(filled, "a library palette's class").toBeUndefined();
  } else {
    expect(filled).toMatch(expected);
  }
}

test(
  "an inner provider writes under its own selector its palettes, the primary's pointers and each outer virtual colour over a palette it replaces, its palette classes at the merged primaryShade, and every palette of the merged theme when it gives a key their text reads, for generated nested themes",
  { tags: ["rule:osechiprovider-writes-generated", "rule:theme-colour-keys"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(nestedDraw, (drawn) => {
        const { outer, inner } = nestedThemesOf(drawn);
        const rules = innerRulesOf(outer, inner);
        const kept =
          !isLibraryClass(paletteClass(drawn.innerName)) &&
          (drawn.innerShades !== undefined || drawn.innerName !== drawn.outerName);
        if (kept) {
          expectInnerRules(drawn, rules);
        } else {
          expect(
            declaresToken(
              rules.flatMap(([, , declarations]) => declarations),
              drawn.innerName,
              "0",
            ),
            "a refused palette",
          ).toBe(false);
        }
      }),
      { numRuns: generatedRuns },
    );
  },
);

test(
  "a theme palette whose shades name its own tokens, as a spread virtual colour's do, writes nothing",
  { tags: ["rule:osechiprovider-writes-generated", "rule:theme-colour-keys"] },
  () => {
    const spread = [...library.virtualColor({ name: "accent", light: "blue", dark: "grape" })];
    for (const accent of [spread, spread.map((shade) => `color-mix(in srgb, ${shade}, white)`)]) {
      const theme: unknown = { colors: { accent } };
      const css = styleOf(
        renderToString(() =>
          createComponent(library.OsechiProvider, {
            theme: theme as CreateTheme.OsechiTheme,
          }),
        ),
      );
      expect(css).toBeUndefined();
    }
  },
);

test("on the server a theme's primaryColor that names no palette writes nothing without a warning, which only the browser's development build gives", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  try {
    const theme: CreateTheme.OsechiTheme = {};
    Reflect.set(theme, "primaryColor", "bleu");
    expect(
      styleOf(renderToString(() => createComponent(library.OsechiProvider, { theme }))),
    ).toBeUndefined();
    expect(warn).not.toHaveBeenCalled();
  } finally {
    warn.mockRestore();
  }
});

test(
  "a colour scheme change made while a component renders on the server throws nothing and writes no transition-stop style into the markup",
  { tags: ["rule:colour-scheme-keep-transitions"] },
  () => {
    function Probe() {
      library.createColorScheme().setColorScheme("dark");
      return null;
    }
    const markup = renderToString(() =>
      createComponent(library.OsechiProvider, {
        get children() {
          return createComponent(Probe, {});
        },
      }),
    );
    expect(markup).not.toContain("transition-stop");
  },
);
