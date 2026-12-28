import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import postcss from "postcss";
import { expect, test } from "vite-plus/test";
import {
  BEHAVIOUR_SDK_LAYER,
  behaviourSdkHiddenRule,
  compileLibrarySource,
  HIDDEN_LAYER,
  LIBRARY_CASCADE_LAYER,
  LIBRARY_CLASS_PREFIX,
  LIBRARY_CLASS_PREFIXES,
  libraryStylex,
  sdkHiddenRuleSource,
  STYLE_PROP_LAYER,
} from "#/build-pipeline.mjs";
import {
  colorLayer,
  colorSchemeLayer,
  componentLayer,
  extensionLayer,
  libraryLayerOrder,
  libraryLayers,
  outerLayerOrder,
} from "#/src/layers.ts";
import { paletteToken, primaryName, shades } from "#/src/color-table.ts";
import { builtComponents, builtSource, dist, libraryOutputs } from "#/tests/built-library.ts";
import { schemeValues, tokenKind, tokenValues } from "../../../scripts/tokens";
import { layersAroundDeclaration, nestedLayerOrder } from "#/tests/cascade-layers.ts";
import { rulesThatStyleThePage } from "#/tests/page-rules.ts";

import {
  stylesheet,
  realHiddenRule,
  libraryPartCondition,
  ownerColorSchemes,
  ownerAttribute,
  whereSchemeIs,
  stylePropSelectorPrefix,
  ownerSchemeHiding,
  ownerDefaultScheme,
  pageRoot,
  type PlacedRule,
  libraryLayer,
  placedRules,
  depthAfterEachCharacter,
  sdkSelectors,
  sdkWhoseHiddenWriterIs,
  colorSchemeLayerRules,
} from "#/tests/built-stylesheet.ts";

test(
  "the stylesheet first orders the behaviour SDK's layer before the library's, then holds the rule the SDK writes at run time to keep a hidden part hidden, read from the SDK's package and narrowed to an element with a class that starts with the stable class prefix, and then every other rule inside the one library cascade layer",
  { tags: ["rule:library-stylesheet-first-orders"] },
  () => {
    const [selector, ...others] = sdkSelectors();
    const narrowed = realHiddenRule.replace(selector, `${selector}${libraryPartCondition}`);
    const order = `@layer ${BEHAVIOUR_SDK_LAYER}, ${LIBRARY_CASCADE_LAYER};\n${narrowed}\n`;
    const layer = stylesheet.slice(order.length);

    expect(others).toEqual([]);
    expect(stylesheet.startsWith(order)).toBe(true);
    expect(layer.startsWith(`@layer ${LIBRARY_CASCADE_LAYER} {`)).toBe(true);

    const depths = depthAfterEachCharacter(layer);
    const firstBrace = layer.indexOf("{");
    const positionsBackAtTopLevel = depths
      .map((depth, position) => (position >= firstBrace && depth === 0 ? position : -1))
      .filter((position) => position !== -1);

    expect(positionsBackAtTopLevel).toEqual([layer.length - 1]);
  },
);

test("every class name carries one of the library's own prefixes", () => {
  const classNames = stylesheet.match(/\.[A-Za-z_][\w-]*/g) ?? [];

  const stylexDefaultPrefix = "x";

  expect(LIBRARY_CLASS_PREFIXES).toContain(LIBRARY_CLASS_PREFIX);
  expect(LIBRARY_CLASS_PREFIXES.filter((prefix) => prefix.startsWith(stylexDefaultPrefix))).toEqual(
    [],
  );
  expect(classNames.length).toBeGreaterThan(0);
  expect(
    classNames.filter(
      (name) => !LIBRARY_CLASS_PREFIXES.some((prefix) => name.startsWith(`.${prefix}`)),
    ),
  ).toEqual([]);
});

test("every declaration marked important sits in the SDK's layer and none in the library's layer, so no rule in `osechi` can outrank a consumer", () => {
  const outsideTheSdkLayer: string[] = [];
  postcss.parse(stylesheet).walkDecls((declaration) => {
    const layers = layersAroundDeclaration(declaration);
    if (declaration.important && layers.at(-1) !== BEHAVIOUR_SDK_LAYER) {
      outsideTheSdkLayer.push(
        `${layers.toReversed().join(" > ") || "no layer"}: ${declaration.toString()}`,
      );
    }
  });

  expect(outsideTheSdkLayer).toEqual([]);
});

test(
  "no selector of the stylesheet names an element type in its subject, and one that requires no class belongs to a rule that declares only custom properties and color-scheme, so the library sets nothing else on a page's own <html> and <body>",
  { tags: ["rule:library-styles-page-own"] },
  () => {
    expect(rulesThatStyleThePage(postcss.parse(stylesheet))).toEqual([]);
  },
);

test.each([
  [
    "a rule built by concatenation",
    'const at = ":where([hidden])"; writeStyle(doc, "id", "@layer ui-sdk { " + at + " { display: none !important } }");',
  ],
  [
    "a rule built from a template with a substitution",
    'const at = ":where([hidden])"; writeStyle(doc, "id", `@layer ui-sdk { ${at} { display: none !important } }`);',
  ],
  [
    "two writes",
    'writeStyle(doc, "a", "@layer ui-sdk { a { display: none !important } }"); writeStyle(doc, "b", "@layer ui-sdk { b { display: none !important } }");',
  ],
  [
    "two rules in one layer",
    'writeStyle(doc, "id", "@layer ui-sdk { a { display: none !important } b { display: none !important } }");',
  ],
  [
    "a second declaration",
    'writeStyle(doc, "id", "@layer ui-sdk { :where([data-part][hidden]) { display: none !important; content-visibility: hidden !important } }");',
  ],
  [
    "a declaration that is not important",
    'writeStyle(doc, "id", "@layer ui-sdk { :where([hidden]) { display: none } }");',
  ],
  [
    "another layer",
    'writeStyle(doc, "id", "@layer other { :where([hidden]) { display: none !important } }");',
  ],
  ["no layer", 'writeStyle(doc, "id", ":where([hidden]) { display: none !important }");'],
  [
    "an unclosed layer",
    'writeStyle(doc, "id", "@layer ui-sdk { :where([hidden]) { display: none !important }");',
  ],
  ["nothing", "return doc;"],
])("the build refuses the SDK's hidden rule when its writer holds %s", (_, body) => {
  expect(() => behaviourSdkHiddenRule(sdkWhoseHiddenWriterIs(body))).toThrow(
    `${sdkHiddenRuleSource.writer} writes`,
  );
});

const standInRule = `@layer ${BEHAVIOUR_SDK_LAYER} { :where([data-part][hidden]) { display: none !important } }`;

test("the build takes the SDK's hidden rule when its writer holds, or reads from a binding of its module, one closed layer block of one rule that declares only display none important, whatever its selector", () => {
  expect(
    behaviourSdkHiddenRule(
      sdkWhoseHiddenWriterIs(`writeStyle(doc, "id", ${JSON.stringify(standInRule)});`),
    ),
  ).toBe(standInRule);
  expect(
    behaviourSdkHiddenRule(
      sdkWhoseHiddenWriterIs(
        'writeStyle(doc, "id", hiddenRule);',
        `var hiddenRule = ${JSON.stringify(standInRule)};\n`,
      ),
    ),
  ).toBe(standInRule);
  expect(realHiddenRule.startsWith(`@layer ${BEHAVIOUR_SDK_LAYER} {`)).toBe(true);
});

test("the build refuses a rule that the SDK's module holds in a binding its writer does not read", () => {
  expect(() =>
    behaviourSdkHiddenRule(
      sdkWhoseHiddenWriterIs("return doc;", `var hiddenRule = ${JSON.stringify(standInRule)};\n`),
    ),
  ).toThrow(`${sdkHiddenRuleSource.writer} writes`);
});

test.each([
  ["border", "0"],
  ["background", "red"],
  ["animation", "spin 1s"],
])(
  "the build refuses %s, a shorthand StyleX leaves out of the stylesheet",
  async (shorthand, value) => {
    const packageRoot = join(import.meta.dirname, "..");
    const compiled = compileLibrarySource({
      filename: join(packageRoot, "src/Probe.tsx"),
      source: `import * as stylex from "@stylexjs/stylex";\nexport const styles = stylex.create({ root: { ${shorthand}: ${JSON.stringify(value)} } });\n`,
      packageRoot,
      stylex: libraryStylex(packageRoot),
    });

    await expect(compiled).rejects.toThrow(`${shorthand} is not supported`);
  },
);

test("a token keeps its public custom property name", () => {
  expect(stylesheet).toContain("--osechi-color-text:");
  expect(readFileSync(join(dist, "tokens.stylex.js"), "utf8")).toContain(
    "var(--osechi-color-text)",
  );
});

test(
  "the stylesheet declares each font token with its default on :root, and sets font-family from the --osechi-font-family token only in rules that require a class, so the page's text keeps the app's font",
  { tags: ["rule:library-text-takes-osechi-font-family"] },
  () => {
    const values = tokenValues();
    const fontTokens = Object.keys(values).filter((token) =>
      token.startsWith("--osechi-font-family"),
    );
    const onTheRoot = placedRules()
      .filter(({ selector }) => selector.split(",").some((part) => part.trim() === pageRoot))
      .flatMap(({ declarations }) => declarations);

    expect(fontTokens).toHaveLength(3);
    expect(fontTokens.filter((token) => !onTheRoot.includes(`${token}:${values[token]}`))).toEqual(
      [],
    );
    const settingTheFont = placedRules().filter(({ declarations }) =>
      declarations.some((declaration) => declaration.startsWith("font-family:")),
    );
    expect(settingTheFont.filter(({ selector }) => !selector.startsWith("."))).toEqual([]);
    expect(
      settingTheFont.filter(({ declarations }) =>
        declarations.includes("font-family:var(--osechi-font-family)"),
      ),
    ).not.toEqual([]);
  },
);

test("the blur of an Overlay ships in the prefixed property too, which Safari before 18 reads", () => {
  expect(stylesheet).toContain("{backdrop-filter:var(--overlay-filter,none)}");
  expect(stylesheet).toContain("{-webkit-backdrop-filter:var(--overlay-filter,none)}");
});

test("an open item's state compiles to a selector on the element's own data-active attribute", () => {
  expect(stylesheet).toMatch(
    new RegExp(`\\.${LIBRARY_CLASS_PREFIX}\\w+\\[data-variant="filled"\\]\\[data-active\\]\\{`),
  );
  expect(stylesheet).not.toMatch(/\[data-active\] \*/);
});

test.each(builtComponents)(
  "%s ships as JSX source with its styles compiled to class names",
  { tags: ["rule:check-covers-component-reads"] },
  (name) => {
    expect(builtSource(name), `${name}.jsx: compile stylex.create away in the build`).not.toContain(
      "stylex.create",
    );
  },
);

test("input validity compiles to the platform's own selector", () => {
  expect(stylesheet).toMatch(new RegExp(`\\.${LIBRARY_CLASS_PREFIX}\\w+:user-invalid\\{`));
});

test(
  "the library layer ranks its colours, then its components, then the component libraries built on it, then its style props, then the colour-scheme rules, and the hidden layer last",
  { tags: ["rule:stylesheet-starts-one-order"] },
  () => {
    expect(libraryLayers).toEqual([
      colorLayer,
      componentLayer,
      extensionLayer,
      STYLE_PROP_LAYER,
      colorSchemeLayer,
      HIDDEN_LAYER,
    ]);
    expect(nestedLayerOrder(libraryLayer())).toEqual([...libraryLayers]);
  },
);

test("the hidden layer holds one rule, display none on a hidden element with a class that starts with the stable class prefix, unless it is hidden until found", () => {
  const rules: string[] = [];
  libraryLayer().walkAtRules("layer", (layer) => {
    if (layer.params !== HIDDEN_LAYER) return;
    layer.walkRules((rule) => {
      rules.push(`${rule.selector}{${rule.nodes.map((node) => node.toString()).join(";")}}`);
    });
  });

  expect(rules).toEqual([
    `[hidden]${libraryPartCondition}:not([hidden="until-found"]){display:none}`,
  ]);
});

test("one rule gives every element with a class that starts with the stable class prefix the font smoothing of the theme's tokens", () => {
  const selectors: string[] = [];
  libraryLayer().walkDecls("-webkit-font-smoothing", ({ parent }) => {
    selectors.push(String(parent));
  });

  expect(selectors).toEqual([
    `${libraryPartCondition}{-webkit-font-smoothing:var(--osechi-font-smoothing-webkit);-moz-osx-font-smoothing:var(--osechi-font-smoothing-mac)}`,
  ]);
});

test("each value of data-osechi-color-scheme sets color-scheme on its element, both schemes for auto so the operating system chooses, once, in the colour-scheme layer and outside any media query", () => {
  const { inside, outside } = colorSchemeLayerRules();
  const colorSchemeOf = ({ declarations }: PlacedRule) =>
    declarations.filter((declaration) => declaration.startsWith("color-scheme:"));
  const written = inside
    .filter((rule) => colorSchemeOf(rule).length > 0)
    .map((rule) => ({ selector: rule.selector, media: rule.media, set: colorSchemeOf(rule) }));

  expect(written).toEqual(
    ownerColorSchemes.map(([scheme, colorScheme]) => ({
      selector: whereSchemeIs(scheme),
      media: undefined,
      set: [`color-scheme:${colorScheme}`],
    })),
  );
  expect(outside.filter((rule) => colorSchemeOf(rule).length > 0)).toEqual([]);
});

test(
  "the colour-scheme layer holds every rule that names data-osechi-color-scheme, beside the defaults on :root and the classes of lightHidden and darkHidden, and no other layer holds one but the rule that points the primary's tokens at the primary palette in each scheme",
  { tags: ["rule:data-color-scheme-light-dark", "rule:palettes-shades-const-lists"] },
  () => {
    const { inside, outside } = colorSchemeLayerRules();
    const hidingClasses = ownerSchemeHiding.map(([className]) => `.${className}`);
    const others = [pageRoot, ...hidingClasses, hidingClasses.join("")];
    const primaryTokens = shades.map((shade) => paletteToken(primaryName, shade));
    const setsOnlyThePrimary = ({ declarations }: PlacedRule) =>
      declarations.every((declaration) =>
        primaryTokens.some((token) => declaration.startsWith(`${token}:`)),
      );

    expect(inside.length).toBeGreaterThan(0);
    expect(
      inside.filter(
        ({ selector }) => !selector.includes(ownerAttribute) && !others.includes(selector),
      ),
    ).toEqual([]);
    expect(
      outside.filter((rule) => rule.selector.includes(ownerAttribute) && !setsOnlyThePrimary(rule)),
    ).toEqual([]);
  },
);

test(
  "no light-dark() reaches the stylesheet: each colour and shadow token's default is its light value, and an element whose data-osechi-color-scheme is light or dark, or auto under each prefers-color-scheme, sets every colour and shadow token to that scheme's value, in the colour-scheme layer",
  { tags: ["rule:light-dark-reaches-built-stylesheet"] },
  () => {
    const tokens = tokenValues();
    const perSchemeTokens = Object.keys(tokens).filter((name) =>
      ["colour", "shadow"].includes(tokenKind(name)),
    );
    const valuesOf = (scheme: "light" | "dark") =>
      perSchemeTokens.map((name) => `${name}:${schemeValues(tokens[name])?.[scheme]}`);
    const placed = placedRules();
    const tokenDeclarations = (rule: PlacedRule) =>
      rule.declarations.filter((declaration) =>
        perSchemeTokens.some((name) => declaration.startsWith(`${name}:`)),
      );
    const rootDefaults = placed.filter((rule) => rule.selector.split(/,\s*/).includes(":root"));
    const perScheme = placed
      .filter(
        (rule) =>
          rule.selector.startsWith(`[${ownerAttribute}`) && tokenDeclarations(rule).length > 0,
      )
      .map((rule) => ({
        selector: rule.selector,
        media: rule.media,
        inColorSchemeLayer: rule.inColorSchemeLayer,
        declarations: tokenDeclarations(rule),
      }));

    expect(perSchemeTokens.length).toBeGreaterThan(0);
    expect(stylesheet.toLowerCase()).not.toContain("light-dark(");
    expect(rootDefaults.flatMap(tokenDeclarations)).toEqual(valuesOf("light"));
    expect(perScheme).toEqual(
      (["light", "dark"] as const).flatMap((scheme) => [
        {
          selector: whereSchemeIs(scheme),
          media: undefined,
          inColorSchemeLayer: true,
          declarations: valuesOf(scheme),
        },
        {
          selector: whereSchemeIs("auto"),
          media: `(prefers-color-scheme: ${scheme})`,
          inColorSchemeLayer: true,
          declarations: valuesOf(scheme),
        },
      ]),
    );
  },
);

test(
  "lightHidden and darkHidden each read one inherited custom property with the style props' prefix in the colour-scheme layer, which ranks after every style prop: none where the scheme hides the element, set by :root for the light scheme, by data-osechi-color-scheme for its own, and by auto under each prefers-color-scheme, and elsewhere a value that leaves the display to the layers before. An element with both classes is hidden in every scheme",
  { tags: ["rule:lighthidden-darkhidden-hide"] },
  () => {
    const { inside } = colorSchemeLayerRules();
    const hidingIn = (scheme: string) =>
      ownerSchemeHiding.map(
        ([, hiddenIn, property]) => `${property}:${hiddenIn === scheme ? "none" : "initial"}`,
      );
    const hidingOf = ({ declarations }: PlacedRule) =>
      declarations.filter((declaration) =>
        ownerSchemeHiding.some(([, , property]) => declaration.startsWith(`${property}:`)),
      );
    const set = inside
      .filter((rule) => hidingOf(rule).length > 0)
      .map((rule) => ({ selector: rule.selector, media: rule.media, hiding: hidingOf(rule) }));
    const read = inside
      .filter(({ selector }) => selector.startsWith(stylePropSelectorPrefix))
      .map(({ selector, media, declarations }) => ({ selector, media, declarations }));

    expect(set).toEqual([
      { selector: pageRoot, media: undefined, hiding: hidingIn(ownerDefaultScheme) },
      ...(["light", "dark"] as const).flatMap((scheme) => [
        { selector: whereSchemeIs(scheme), media: undefined, hiding: hidingIn(scheme) },
        {
          selector: whereSchemeIs("auto"),
          media: `(prefers-color-scheme: ${scheme})`,
          hiding: hidingIn(scheme),
        },
      ]),
    ]);
    expect(read).toEqual([
      ...ownerSchemeHiding.map(([className, , property]) => ({
        selector: `.${className}`,
        media: undefined,
        declarations: [`display:var(${property},revert-layer)`],
      })),
      {
        selector: ownerSchemeHiding.map(([className]) => `.${className}`).join(""),
        media: undefined,
        declarations: ["display:none"],
      },
    ]);
    expect(libraryLayers.indexOf(colorSchemeLayer)).toBeGreaterThan(
      libraryLayers.indexOf(STYLE_PROP_LAYER),
    );
  },
);

test("the stylesheet first ranks the SDK's layer before the library's, and the library layer first names its sub-layers in the order it ranks them, the hidden layer last. StyleX's layers sit in the first sub-layer", () => {
  const statement = (node: postcss.ChildNode | undefined) =>
    node?.type === "atrule" ? `@layer ${node.params};` : node?.toString();
  const [opening] = postcss.parse(stylesheet).nodes;
  const [first] = libraryLayer().nodes ?? [];
  let components: postcss.AtRule | undefined;
  libraryLayer().each((node) => {
    if (node.type === "atrule" && node.name === "layer" && node.params === componentLayer) {
      components = node;
    }
  });

  expect(statement(opening)).toBe(outerLayerOrder);
  expect(statement(first)).toBe(libraryLayerOrder);
  expect(components && nestedLayerOrder(components).length).toBeGreaterThan(0);
});

test("no rule outside the colours layer sets a custom property the colours layer sets, so no later layer repeats a default colorRules gives, on :root or on the colour class, and takes it over", () => {
  const layersSetting = new Map<string, Set<boolean>>();
  postcss.parse(stylesheet).walkDecls(/^--/, (declaration) => {
    const inColors = layersAroundDeclaration(declaration).includes(colorLayer);
    layersSetting.set(
      declaration.prop,
      (layersSetting.get(declaration.prop) ?? new Set()).add(inColors),
    );
  });
  const setInColors = [...layersSetting].filter(([, where]) => where.has(true));

  expect(setInColors.length).toBeGreaterThan(0);
  expect(setInColors.filter(([, where]) => where.has(false)).map(([property]) => property)).toEqual(
    [],
  );
});

const distFiles = libraryOutputs
  .flatMap((output) => readdirSync(output.dist, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name));

test(
  "no file of dist names the StyleX package, so a consumer installs it for nothing, and no declaration names a path that only the repository maps",
  { tags: ["rule:library-dist-needs-no-stylex"] },
  () => {
    const naming = distFiles.filter((file) => /@stylexjs\//.test(readFileSync(file, "utf8")));
    const mapped = distFiles
      .filter((file) => file.endsWith(".d.ts"))
      .filter((file) => /["']#\//.test(readFileSync(file, "utf8")));

    expect(distFiles.some((file) => file.endsWith("index.d.ts"))).toBe(true);
    expect(naming).toEqual([]);
    expect(mapped).toEqual([]);
  },
);

test("the pointer over a press and the weight of a label come from the theme's tokens in every rule of the built stylesheet", () => {
  const stated = placedRules()
    .flatMap(({ declarations }) => declarations)
    .filter((declaration) => /^(?:[\w-]*cursor:\s*pointer|font-weight:\s*\d+)$/.test(declaration));

  expect(stated).toEqual([]);
});

const stylesheetGzipBudget = 44_013;

test(
  "the built stylesheet stays within its gzip budget, the size a consumer downloads when its server compresses at level 9",
  { tags: ["rule:stylesheet-gzip-budget"] },
  () => {
    const gzipped = gzipSync(readFileSync(join(dist, "styles.css")), { level: 9 }).length;

    expect(gzipped).toBeLessThanOrEqual(stylesheetGzipBudget);
  },
);

test("only the entry for an agent brings the code that tells an agent of the native fields, so an app without an agent does not load it", () => {
  const importers = readdirSync(dist)
    .filter((file) => /\.jsx?$/.test(file))
    .filter((file) => readFileSync(join(dist, file), "utf8").includes("tell-agent-of-text.js"));

  expect(importers).toEqual(["agent.jsx"]);
});
