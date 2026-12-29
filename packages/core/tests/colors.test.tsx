import * as fc from "fast-check";
import postcss from "postcss";
import type { CompiledStyles } from "@stylexjs/stylex";
import { expect, expectTypeOf, test, vi } from "vite-plus/test";
import { LIBRARY_CASCADE_LAYER } from "#/build-pipeline.mjs";
import {
  colorClass,
  colorClassPrefix,
  colorProperty,
  colorVariantTable,
  customColorClass,
  type Palette,
  type Shade,
  paletteClass,
  palettes,
  paletteToken,
  primaryName,
  primaryPalette,
  shadeClass,
  shadeProperty,
  shades,
  slotDefaults,
  contrastLuminance,
  luminanceWeights,
  namedPalettes,
  textWithoutAPalette,
  variantAttribute,
  whiteTextClass,
  writtenColor,
} from "#/src/color-table.ts";
import { stylePropClassPrefix } from "#/src/style-prop-table.ts";
import { colorLayer, libraryLayers } from "#/src/layers.ts";
import { type ColorProps, resolveColor, type OsechiColor } from "#/src/colors.ts";
import type { createParts, PartsOptions } from "#/src/parts.ts";
import type * as library from "#/src/index.ts";
import { builtStylesheet } from "#/tests/built-library.ts";
import { layersAround } from "#/tests/cascade-layers.ts";
import { render } from "#/tests/fixture-markup.ts";
import { classesOf, declarationsIn, rootElementOf, valuesOf } from "#/tests/markup.ts";
import {
  linearSrgb,
  mixedInOklab,
  type Oklch,
  oklabOf,
  parsedOklch,
  transparentOklch,
} from "../../../tests/support/oklch.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { schemeValues, tokenKind, tokenValues } from "../../../scripts/tokens";

const primaryColorsFile = "packages/core/src/primary-colors.stylex.ts";
const primaryRoots = ":root,[data-osechi-color-scheme]";
const variantColorsFile = "packages/core/src/variant-colors.stylex.ts";
const named = namedPalettes;
const variants = Object.keys(colorVariantTable);
const variantsOfButton = Object.keys({
  default: true,
  filled: true,
  light: true,
  outline: true,
  subtle: true,
  transparent: true,
  white: true,
  gradient: true,
} satisfies Record<NonNullable<library.ButtonProps["variant"]>, true>);
const slots = Object.keys(colorVariantTable.default.palette);

type Placed = { selector: string; declarations: Record<string, string>; layers: string[] };

function placed(): Placed[] {
  const found: Placed[] = [];
  postcss.parse(builtStylesheet).walkRules((rule) => {
    found.push({
      selector: rule.selector,
      declarations: Object.fromEntries(
        rule.nodes.flatMap((node) => (node.type === "decl" ? [[node.prop, node.value]] : [])),
      ),
      layers: layersAround(rule),
    });
  });
  return found;
}

const rules = placed();
const colourRules = rules.filter(({ layers }) => layers.includes(colorLayer));

function ruleFor(selector: string): Record<string, string> {
  return rules.find((rule) => rule.selector === selector)?.declarations ?? {};
}

function rootOf(props: Record<string, unknown>) {
  return rootElementOf(render("Button", props));
}

function styleOf(props: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(declarationsIn(valuesOf(rootOf(props), "style")[0]));
}

test("the colour tokens hold exactly one token for each shade of each palette of the colour table, and none for an alias", () => {
  const colourTokens = Object.keys(tokenValues()).filter((name) => tokenKind(name) === "colour");
  const ofAPalette = (name: string) =>
    named.some((palette) => name.startsWith(`--osechi-color-${palette}-`));

  expect(colourTokens.filter(ofAPalette).toSorted()).toEqual(
    palettes.flatMap((palette) => shades.map((shade) => paletteToken(palette, shade))).toSorted(),
  );
});

const primaryPointed = Object.fromEntries(
  shades.map((shade) => [
    paletteToken(primaryName, shade),
    `var(${paletteToken(primaryPalette, shade)})`,
  ]),
);

test("every rule of the colours layer, the first sub-layer of the library's, but the primary's on the scheme roots, selects a class with the colours' own prefix, which neither starts nor is started by the prefix of StyleX and the style props, and sets custom properties only", () => {
  expect(libraryLayers[0]).toBe(colorLayer);
  expect(colorClassPrefix.startsWith(stylePropClassPrefix)).toBe(false);
  expect(stylePropClassPrefix.startsWith(colorClassPrefix)).toBe(false);
  expect(colourRules.length).toBeGreaterThan(0);
  expect(
    colourRules.filter(
      ({ selector, declarations, layers }) =>
        (!selector.startsWith(`.${colorClassPrefix}`) &&
          !(
            selector === primaryRoots &&
            Object.keys(declarations).every((name) => name in primaryPointed)
          )) ||
        Object.keys(declarations).some((property) => !property.startsWith("--")) ||
        layers.join(" ") !== [colorLayer, LIBRARY_CASCADE_LAYER].join(" "),
    ),
  ).toEqual([]);
});

test("the primary's StyleX constants name exactly the shades, in their order, each reading the token paletteToken names for the primary, so colorRules alone gives the primary a value", () => {
  expect(tokenValues(primaryColorsFile)).toEqual(
    Object.fromEntries(shades.map((shade) => [shade, `var(${paletteToken(primaryName, shade)})`])),
  );
  expect(Object.keys(tokenValues(primaryColorsFile))).toEqual([...shades]);
});

test.each(named)(
  "the class of %s sets every shade from its own palette's tokens, or for the primary from the primary's alias, and its filled shades from its shades 6 and 7",
  (palette) => {
    expect(ruleFor(`.${paletteClass(palette)}`)).toEqual({
      ...Object.fromEntries(
        shades.map((shade) => [shadeProperty(shade), `var(${paletteToken(palette, shade)})`]),
      ),
      [shadeProperty("filled")]: `var(${shadeProperty("6")})`,
      [shadeProperty("filled-hover")]: `var(${shadeProperty("7")})`,
    });
  },
);

test("the primary's tokens point at the primary palette's only in the colours layer, on :root and on every element with a colour scheme, and the variant slots get their defaults only from the colour class there, so no later layer resets them at :root", () => {
  const pointing = rules
    .filter(({ declarations }) => paletteToken(primaryName, "6") in declarations)
    .map(({ selector, declarations, layers }) => ({
      selector: selector.split(/,\s*/)[0],
      inColors: layers.includes(colorLayer),
      declarations,
    }));

  expect(pointing).toEqual([{ selector: ":root", inColors: true, declarations: primaryPointed }]);
  expect(colourRules.filter(({ selector }) => selector === primaryRoots)).toHaveLength(1);
  expect(
    rules
      .filter(({ declarations }) => slots.some((slot) => slot in declarations))
      .filter(({ layers }) => !layers.includes(colorLayer))
      .map(({ selector }) => selector),
  ).toEqual([]);
});

test(
  "an element with a colour class resets every slot to its default in slotDefaults, which variant-colors.stylex.ts only names, so a variant the table does not hold falls back to the default variant and a custom variant that sets only its background and colour hovers on its background with no border",
  { tags: ["rule:palettes-shades-const-lists"] },
  () => {
    const reset = ruleFor(`.${colorClass}`);

    const written = tokenValues(variantColorsFile);

    expect(Object.keys(reset)).toEqual(slots);
    expect(reset).toEqual(slotDefaults);
    expect(Object.values(written)).toEqual(slots.map((slot) => `var(${slot})`));
    expect(reset["--osechic-variant-hover"]).toBe("var(--osechic-variant-background)");
    expect(valuesOf(rootOf({ variant: "nonsense" }), variantAttribute)).toEqual(["filled"]);
  },
);

test.each(variants)(
  "the variant %s sets every slot for a palette, and for a given shade or colour reads that colour",
  (variant) => {
    const forAPalette = ruleFor(`.${colorClass}[${variantAttribute}="${variant}"]`);
    const forAShade = ruleFor(`.${shadeClass}[${variantAttribute}="${variant}"]`);
    const slotsReadingTheColor = Object.entries(
      colorVariantTable[variant as keyof typeof colorVariantTable].color,
    )
      .filter(([, value]) => value === writtenColor || typeof value !== "string")
      .map(([slot]) => slot);

    expect(Object.keys(forAPalette)).toEqual(slots);
    expect(Object.keys(forAShade)).toEqual(slots);
    expect(
      slotsReadingTheColor.filter((slot) => !forAShade[slot]?.includes(`var(${colorProperty})`)),
    ).toEqual([]);
  },
);

test.each(named)(
  "naming the palette %s gives its class and writes no custom property",
  (palette) => {
    expect(classesOf(rootOf({ color: palette }))).toEqual(
      expect.arrayContaining([colorClass, paletteClass(palette)]),
    );
    expect(styleOf({ color: palette })).toEqual({});
  },
);

test("with no color and no variant the root takes the primary palette and the component's default variant, and writes no custom property", () => {
  expect(classesOf(rootOf({}))).toEqual(
    expect.arrayContaining([colorClass, paletteClass(primaryName)]),
  );
  expect(styleOf({})).toEqual({});
  expect(valuesOf(rootOf({}), variantAttribute)).toEqual(["filled"]);
});

test("a shade of a palette gives the palette's class and the shade class and writes one custom property, the shade, through the primary's alias for the primary", () => {
  for (const palette of named) {
    for (const shade of shades) {
      const color = `${palette}.${shade}`;
      expect(classesOf(rootOf({ color }))).toEqual(
        expect.arrayContaining([colorClass, paletteClass(palette), shadeClass]),
      );
      expect(styleOf({ color })).toEqual({
        [colorProperty]: `var(${paletteToken(palette, shade)})`,
      });
    }
  }
});

test("autoContrast is on unless it is false: only false gives the root the class that makes the text on a solid colour white, and a given shade or colour computes its text from itself", () => {
  expect(classesOf(rootOf({}))).not.toContain(whiteTextClass);
  expect(classesOf(rootOf({ autoContrast: true }))).not.toContain(whiteTextClass);
  expect(classesOf(rootOf({ autoContrast: false }))).toContain(whiteTextClass);
  expect(ruleFor(`.${whiteTextClass}`)).toEqual({
    [shadeProperty("contrast")]: textWithoutAPalette,
  });
  expect(ruleFor(`.${shadeClass}`)[shadeProperty("contrast")]).toContain(`var(${colorProperty})`);
});

test("any other CSS colour, a hex colour of 3, 4, 6 or 8 digits, a system colour, currentcolor and contrast-color() included, writes one custom property, itself, with the shade and custom classes, and a value that is no colour, such as red-6, blue.12, the typo bleu, the keyword inherit, Red or RGB() in capitals, a hex colour of any other count of digits, #zzz, or one that holds ;, { or }, falls back to the primary palette and writes nothing", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.oneof(
        fc
          .stringMatching(/^#(?:[\da-fA-F]{3,4}|[\da-fA-F]{6}|[\da-fA-F]{8})$/)
          .map((color) => ({ color, valid: true })),
        fc
          .stringMatching(/^#(?:[\da-fA-F]{1,2}|[\da-fA-F]{5}|[\da-fA-F]{7}|[\da-fA-F]{9,12})$/)
          .map((color) => ({ color, valid: false })),
        fc
          .constantFrom(
            "oklch(0.5 0.1 20)",
            "rgb(10 20 30)",
            "transparent",
            "rebeccapurple",
            "currentColor",
            "currentcolor",
            "CanvasText",
            "AccentColor",
            "contrast-color(red)",
          )
          .map((color) => ({ color, valid: true })),
        fc
          .constantFrom(
            "red-6",
            "blue.12",
            "#f00;",
            "red}",
            "a{b",
            "bleu",
            "inherit",
            "Red",
            "#zzz",
            "#12345",
            "RGB(10 20 30)",
            "Oklch(0.5 0.1 20)",
          )
          .map((color) => ({ color, valid: false })),
      ),
      fc.constantFrom(...variantsOfButton),
      ({ color, valid }, variant) => {
        const props = { color, variant };
        const classes = classesOf(rootOf(props));

        expect(valuesOf(rootOf(props), variantAttribute)).toEqual([variant]);
        if (valid) {
          expect(classes).toEqual(
            expect.arrayContaining([colorClass, shadeClass, customColorClass]),
          );
          expect(styleOf(props)).toEqual({ [colorProperty]: color });
        } else {
          expect(classes).toEqual(expect.arrayContaining([colorClass, paletteClass(primaryName)]));
          expect(styleOf(props)).toEqual({});
        }
      },
    ),
  );
});

test("on the server a color that is no colour falls back to the primary palette without a warning, which only the browser's development build gives", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  try {
    expect(classesOf(rootOf({ color: "red-6" }))).toContain(paletteClass(primaryName));
    expect(warn).not.toHaveBeenCalled();
  } finally {
    warn.mockRestore();
  }
});

test("the autoContrast threshold is the WCAG crossover, where black and white text contrast alike, and its weights are WCAG's", () => {
  const withWhite = 1.05 / (contrastLuminance + 0.05);
  const withBlack = (contrastLuminance + 0.05) / 0.05;

  expect(withWhite).toBeCloseTo(withBlack, 12);
  expect(Object.values(luminanceWeights)).toEqual([0.2126, 0.7152, 0.0722]);
});

test("the colour style props resolve a palette, its shade and the primary the way color does", () => {
  const styleOfBox = (props: Record<string, unknown>) =>
    Object.fromEntries(declarationsIn(valuesOf(rootElementOf(render("Box", props)), "style")[0]));

  expect(styleOfBox({ c: "primary" })).toEqual({
    "--sx-c": `var(${paletteToken(primaryName, "6")})`,
  });
  expect(styleOfBox({ bg: "red.3" })).toEqual({ "--sx-bg": `var(${paletteToken("red", "3")})` });
  expect(styleOfBox({ c: "red-6" })).toEqual({ "--sx-c": `var(${paletteToken("red", "6")})` });
});

const schemes = ["light", "dark"] as const;
type Scheme = (typeof schemes)[number];
type InScheme = (scheme: Scheme) => Oklch;
type Given = { color: string; colour: InScheme; nine: InScheme };
type Painted = Record<"background" | "hover" | "color" | "border", Oklch>;

const tokens = tokenValues();
const namedColours: Record<string, Oklch> = {
  [textWithoutAPalette]: { lightness: 1, chroma: 0, hue: 0, alpha: 1 },
};
const transparent = "transparent";
const slotOf = {
  background: "--osechic-variant-background",
  hover: "--osechic-variant-hover",
  color: "--osechic-variant-color",
  border: "--osechic-variant-border",
} as const satisfies Record<keyof Painted, string>;
const aliasDeclarations =
  rules.find(
    ({ layers, declarations }) =>
      layers.includes(colorLayer) && paletteToken(primaryName, "6") in declarations,
  )?.declarations ?? {};

function oklchOf(written: string): Oklch {
  const colour = parsedOklch(written);
  if (colour === undefined) throw new Error(`${written} is no oklch() colour`);
  return colour;
}

function argumentsOf(inside: string): string[] {
  const found = [""];
  let depth = 0;
  for (const character of inside) {
    depth += character === "(" ? 1 : character === ")" ? -1 : 0;
    if (character === "," && depth === 0) found.push("");
    else found[found.length - 1] += character;
  }
  return found.map((each) => each.trim());
}

function matches(selector: string, classes: string[], variant: string): boolean {
  const match = /^((?:\.[\w-]+)+)(?:\[([\w-]+)="([^"]*)"\])?$/.exec(selector.trim());
  if (!match) throw new Error(`the colour rule ${selector} is no class with an optional attribute`);
  const [, classList, attribute, value] = match;
  return (
    classList
      .split(".")
      .slice(1)
      .every((name) => classes.includes(name)) &&
    (attribute === undefined || (attribute === variantAttribute && value === variant))
  );
}

function declarationsOn(color: string, variant: string): Record<string, string> {
  const props = { color, variant };
  const classes = classesOf(rootOf(props));
  const matched = colourRules.flatMap((rule, order) => {
    if (rule.selector === primaryRoots) return [];
    const selectors = rule.selector.split(",").filter((each) => matches(each, classes, variant));
    return selectors.length === 0
      ? []
      : [{ rule, order, weight: selectors[0].split(/[.[]/).length }];
  });
  return Object.assign(
    {},
    ...matched
      .toSorted((one, other) => one.weight - other.weight || one.order - other.order)
      .map(({ rule }) => rule.declarations),
    styleOf(props),
  );
}

function evaluatedVariable(name: string, on: Record<string, string>, scheme: Scheme): Oklch {
  const declared = on[name] ?? aliasDeclarations[name];
  if (declared !== undefined) return evaluated(declared, on, scheme);
  const token = tokens[name] === undefined ? undefined : schemeValues(tokens[name]);
  if (token === undefined) throw new Error(`nothing sets ${name}`);
  return oklchOf(token[scheme]);
}

function evaluatedMix(written: string, mix: string, on: Record<string, string>, scheme: Scheme) {
  const [space, first, second] = argumentsOf(mix);
  const percent = /^(.*) ([\d.]+)%$/.exec(first);
  if (space !== "in oklab" || !percent) throw new Error(`${written} is no oklab mix`);
  return mixedInOklab(
    evaluated(percent[1], on, scheme),
    Number(percent[2]),
    evaluated(second, on, scheme),
  );
}

function evaluated(value: string, on: Record<string, string>, scheme: Scheme): Oklch {
  const written = value.trim();
  if (written === transparent) return transparentOklch;
  if (written in namedColours) return namedColours[written];
  if (written.startsWith("oklch(")) return oklchOf(written);
  const call = /^([\w-]+)\((.*)\)$/.exec(written);
  if (call?.[1] === "var") return evaluatedVariable(call[2].trim(), on, scheme);
  if (call?.[1] === "color-mix") return evaluatedMix(written, call[2], on, scheme);
  const relative = /^color\(from (.*) srgb-linear .*\)$/.exec(written);
  if (relative) return crossoverText(evaluated(relative[1], on, scheme));
  throw new Error(`${written} is no colour this check reads`);
}

function crossoverText(colour: Oklch): Oklch {
  const [red, green, blue] = linearSrgb(colour);
  const { r, g, b } = luminanceWeights;
  const lightness = r * red + g * green + b * blue < contrastLuminance ? 1 : 0;
  return { lightness, chroma: 0, hue: 0, alpha: 1 };
}

function painted(color: string, variant: string, scheme: Scheme): Painted {
  const on = declarationsOn(color, variant);
  return {
    background: evaluated(on[slotOf.background], on, scheme),
    hover: evaluated(on[slotOf.hover], on, scheme),
    color: evaluated(on[slotOf.color], on, scheme),
    border: evaluated(on[slotOf.border], on, scheme),
  };
}

function tokenIn(name: string, scheme: Scheme): Oklch {
  return evaluated(`var(${name})`, {}, scheme);
}

const paintsNoColour = /^(?:--osechi-|none$|transparent$)/;
const neutralVariants = variants.filter((variant) => {
  const { palette, color } = colorVariantTable[variant as keyof typeof colorVariantTable];
  return [palette, color]
    .flatMap((row) => Object.values<unknown>(row))
    .every((value) => paintsNoColour.test(String(value)));
});

const documentedMixes: Record<string, (given: Given, scheme: Scheme) => Painted> = {
  filled: (given, scheme) => {
    const colour = given.colour(scheme);
    const text = crossoverText(colour);
    return {
      background: colour,
      hover: mixedInOklab(colour, 90, text),
      color: text,
      border: transparentOklch,
    };
  },
  light: (given, scheme) => ({
    background: mixedInOklab(given.colour(scheme), 15, transparentOklch),
    hover: mixedInOklab(given.colour(scheme), 20, transparentOklch),
    color: given.nine(scheme),
    border: transparentOklch,
  }),
  outline: (given, scheme) => ({
    background: transparentOklch,
    hover: mixedInOklab(given.colour(scheme), 5, transparentOklch),
    color: given.colour(scheme),
    border: given.colour(scheme),
  }),
  subtle: (given, scheme) => ({
    background: transparentOklch,
    hover: mixedInOklab(given.colour(scheme), 12, transparentOklch),
    color: given.colour(scheme),
    border: transparentOklch,
  }),
  transparent: (given, scheme) => ({
    background: transparentOklch,
    hover: transparentOklch,
    color: given.colour(scheme),
    border: transparentOklch,
  }),
  white: (given, scheme) => ({
    background: tokenIn("--osechi-color-surface", scheme),
    hover: tokenIn("--osechi-color-surface-secondary", scheme),
    color: given.colour(scheme),
    border: transparentOklch,
  }),
  gradient: (given, scheme) => ({
    background: given.colour(scheme),
    hover: given.colour(scheme),
    color: crossoverText(given.colour(scheme)),
    border: transparentOklch,
  }),
};

function inOklab(colour: Oklch): number[] {
  return [...oklabOf(colour), colour.alpha].map((channel) => Math.round(channel * 1e6) / 1e6 || 0);
}

function asLab(colours: Painted): Record<string, number[]> {
  return Object.fromEntries(
    Object.entries(colours).map(([slot, colour]) => [slot, inOklab(colour)]),
  );
}

const givenShade = fc
  .constantFrom(
    ...named.flatMap((palette) =>
      shades.map((shade): { palette: Palette; shade: Shade } => ({ palette, shade })),
    ),
  )
  .map(({ palette, shade }): Given => ({
    color: `${palette}.${shade}`,
    colour: (scheme) => tokenIn(paletteToken(palette, shade), scheme),
    nine: (scheme) => tokenIn(paletteToken(palette, "9"), scheme),
  }));
const givenCssColour = fc
  .tuple(
    fc.integer({ min: 0, max: 1000 }),
    fc.integer({ min: 0, max: 400 }),
    fc.integer({ min: 0, max: 3599 }),
  )
  .map(([lightness, chroma, hue]): Given => {
    const color = `oklch(${lightness / 1000} ${chroma / 1000} ${hue / 10})`;
    return {
      color,
      colour: () => oklchOf(color),
      nine: (scheme) => mixedInOklab(oklchOf(color), 70, tokenIn("--osechi-color-text", scheme)),
    };
  });

test("a given shade or CSS colour is painted with the documented mixes in every variant, filled with its text black or white, whichever contrasts more, and its hover 90% toward that text, light at 15% and hovered at 20%, outline hovered at 5%, subtle hovered at 12%, transparent, white on the surface, and gradient under the gradient on itself, in both schemes; its contrast is the consumer's", async (context) => {
  expect(Object.keys(documentedMixes).toSorted()).toEqual(
    variants.filter((variant) => !neutralVariants.includes(variant)).toSorted(),
  );
  await assertProperty(
    context,
    fc.property(
      fc.oneof(givenShade, givenCssColour),
      fc.constantFrom(...Object.keys(documentedMixes)),
      fc.constantFrom(...schemes),
      (given, variant, scheme) => {
        expect(asLab(painted(given.color, variant, scheme))).toEqual(
          asLab(documentedMixes[variant](given, scheme)),
        );
      },
    ),
  );
});

type Probe<Own> = Own & { class?: string };
type PropsTaken<Own, Options extends PartsOptions<string, Probe<Own>>> = Parameters<
  typeof createParts<string, Record<"root", CompiledStyles>, Probe<Own>, Options>
>[2];

type Listed = "filled" | "light";
type ListedOption = { readonly variants: readonly Listed[]; readonly default: "filled" };

test("createParts refuses, by type, the props of a component that takes ColorProps unless its options give the color option", () => {
  expectTypeOf<Probe<ColorProps<Listed>>>().not.toExtend<
    PropsTaken<ColorProps<Listed>, { keep: [] }>
  >();
  expectTypeOf<Probe<ColorProps<Listed>>>().toExtend<
    PropsTaken<ColorProps<Listed>, { color: ListedOption }>
  >();
  expectTypeOf<Probe<{ label?: string }>>().toExtend<
    PropsTaken<{ label?: string }, { keep: ["label"] }>
  >();
});

test(
  "createParts refuses, by type, a component whose variant takes one its color option does not list, and lets a component without the color option have a variant of its own",
  { tags: ["rule:component-one-shape-function"] },
  () => {
    expectTypeOf<Probe<ColorProps<Listed | "outline">>>().not.toExtend<
      PropsTaken<ColorProps<Listed | "outline">, { color: ListedOption }>
    >();
    expectTypeOf<Probe<{ variant?: "pills" }>>().toExtend<
      PropsTaken<{ variant?: "pills" }, { keep: ["variant"] }>
    >();
  },
);

test("a variant the component's color option does not list falls back to its default", () => {
  const option: ListedOption = { variants: ["filled", "light"], default: "filled" };

  expect(resolveColor(option, { variant: "light" }, {}).mod).toEqual({
    [variantAttribute]: "light",
  });
  expect(resolveColor(option, { variant: "outline" }, {}).mod).toEqual({
    [variantAttribute]: "filled",
  });
});

test("OsechiColor takes a palette, a palette's shade, a CSS colour keyword, a system colour, a hex colour and a colour function, contrast-color() included, and refuses, by type, a typo, a CSS-wide keyword, a name or function in capitals, and a hex colour whose first three characters are not hex digits", () => {
  expectTypeOf<"CanvasText">().toExtend<OsechiColor>();
  expectTypeOf<"AccentColorText">().toExtend<OsechiColor>();
  expectTypeOf<"currentcolor">().toExtend<OsechiColor>();
  expectTypeOf<"contrast-color(red)">().toExtend<OsechiColor>();
  expectTypeOf<"canvastext">().not.toExtend<OsechiColor>();
  expectTypeOf<"#ABC">().toExtend<OsechiColor>();
  expectTypeOf<"#a1b2">().toExtend<OsechiColor>();
  expectTypeOf<"#AABBCCDD">().toExtend<OsechiColor>();
  expectTypeOf<"#zzz">().not.toExtend<OsechiColor>();
  expectTypeOf<"#12">().not.toExtend<OsechiColor>();
  expectTypeOf<"#">().not.toExtend<OsechiColor>();
  expectTypeOf<"RGB(1 2 3)">().not.toExtend<OsechiColor>();
  expectTypeOf<"red">().toExtend<OsechiColor>();
  expectTypeOf<"primary.6">().toExtend<OsechiColor>();
  expectTypeOf<"rebeccapurple">().toExtend<OsechiColor>();
  expectTypeOf<"transparent">().toExtend<OsechiColor>();
  expectTypeOf<"currentColor">().toExtend<OsechiColor>();
  expectTypeOf<"#0af">().toExtend<OsechiColor>();
  expectTypeOf<"oklch(0.5 0.1 20)">().toExtend<OsechiColor>();
  expectTypeOf<"var(--brand)">().toExtend<OsechiColor>();
  expectTypeOf<"bleu">().not.toExtend<OsechiColor>();
  expectTypeOf<"inherit">().not.toExtend<OsechiColor>();
  expectTypeOf<"Red">().not.toExtend<OsechiColor>();
  expectTypeOf<"red-6">().not.toExtend<OsechiColor>();
});

test("the package exports ColorProps with its constraint, ColorVariant, and a bare ColorProps offers every variant of the table", () => {
  expectTypeOf<library.ColorProps>().toEqualTypeOf<library.ColorProps<library.ColorVariant>>();
  expectTypeOf<library.ColorVariant>().toEqualTypeOf<keyof typeof colorVariantTable>();
});
