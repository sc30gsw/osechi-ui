import {
  colorClass,
  colorProperty,
  colorVariantTable,
  contrastLuminance,
  filledShades,
  gradientImage,
  luminanceThresholdProperty,
  luminanceWeights,
  slotDefaults,
  tintShades,
  contrastShade,
  customColorClass,
  derivedShades,
  namedPalettes,
  paletteClass,
  paletteToken,
  primaryName,
  primaryPalette,
  type ColorSlotValue,
  type Mix,
  shadeClass,
  shadeProperty,
  solidShade,
  shades,
  textWithoutAPalette,
  variantAttribute,
  type VariantRow,
  whiteTextClass,
  writtenColor,
} from "#/src/color-table.ts";
import { colorSchemeAttribute } from "#/src/color-schemes.ts";

const theColor = `var(${colorProperty})`;
const schemeRoots = `:root,[${colorSchemeAttribute}]`;

const encodingPower = 2.4;
const encodedBlack = 0.052;

function drawnOver(page: string, channel: string): string {
  const encoded = `max(pow(max(${channel}, 0), ${1 / encodingPower}), ${encodedBlack})`;
  return `pow(alpha * ${encoded} + (1 - alpha) * (${page}), ${encodingPower})`;
}

export function contrastingText(colour: string, page?: string): string {
  const { r, g, b } = luminanceWeights;
  const [red, green, blue] = ["r", "g", "b"].map((channel) =>
    page === undefined ? channel : drawnOver(page, channel),
  );
  const channel = `clamp(0, (var(${luminanceThresholdProperty}, ${contrastLuminance}) - (${r} * ${red} + ${g} * ${green} + ${b} * ${blue})) * 1000000, 1)`;
  return `color(from ${colour} srgb-linear ${channel} ${channel} ${channel} / 1)`;
}

function mixed([percent, toward]: Mix): string {
  return `color-mix(in oklab, ${theColor} ${percent}%, ${slotValue(toward)})`;
}

function declared(declarations: readonly (readonly [string, string])[]): string {
  return declarations.map(([property, value]) => `${property}:${value}`).join(";");
}

export type Declaration = readonly [property: string, value: string];

export function paletteDeclarations(palette: string): readonly Declaration[] {
  return [
    ...shades.map((shade): Declaration => [
      shadeProperty(shade),
      `var(${paletteToken(palette, shade)})`,
    ]),
    ...Object.entries(filledShades).map(([name, shade]): Declaration => [
      shadeProperty(name),
      `var(${shadeProperty(shade)})`,
    ]),
  ];
}

const shadeDeclarations: readonly Declaration[] = [
  [shadeProperty(solidShade), theColor],
  [shadeProperty("filled"), theColor],
  ...Object.entries(tintShades).map(([shade, mix]): Declaration => [
    shadeProperty(shade),
    mixed(mix),
  ]),
  [shadeProperty(contrastShade), contrastingText(theColor)],
];

const whiteTextDeclarations: readonly Declaration[] = [
  [shadeProperty(contrastShade), textWithoutAPalette],
];

const derivedDeclarations: readonly Declaration[] = Object.entries(derivedShades).map(
  ([shade, mix]): Declaration => [shadeProperty(shade), mixed(mix)],
);

export function colorDeclarations(palette: string | undefined): readonly Declaration[] {
  return [
    ...(palette === undefined ? derivedDeclarations : paletteDeclarations(palette)),
    ...shadeDeclarations,
  ];
}

export const declaredBesideAPalette: readonly (readonly [
  className: string,
  properties: readonly string[],
])[] = [
  [shadeClass, shadeDeclarations.map(([property]) => property)],
  [whiteTextClass, whiteTextDeclarations.map(([property]) => property)],
];

export function slotValue(value: ColorSlotValue): string {
  if (typeof value !== "string") return mixed(value);
  if (value === "gradient") return gradientImage;
  if (value === "transparent" || value === "none") return value;
  if (value === writtenColor) return theColor;
  return value.startsWith("--") ? `var(${value})` : `var(${shadeProperty(value)})`;
}

function variantRule(selector: string, slots: VariantRow[keyof VariantRow]): string {
  return `${selector}{${declared(Object.entries(slots).map(([slot, value]) => [slot, slotValue(value)]))}}`;
}

export function colorRules(): string {
  const variants = Object.entries(colorVariantTable);
  const rules = [
    `${schemeRoots}{${declared(
      shades.map((shade): Declaration => [
        paletteToken(primaryName, shade),
        `var(${paletteToken(primaryPalette, shade)})`,
      ]),
    )}}`,
    ...namedPalettes.map(
      (palette) => `.${paletteClass(palette)}{${declared(paletteDeclarations(palette))}}`,
    ),
    `.${shadeClass}{${declared(shadeDeclarations)}}`,
    `.${customColorClass}{${declared(derivedDeclarations)}}`,
    `.${whiteTextClass}{${declared(whiteTextDeclarations)}}`,
    `.${colorClass}{${declared(Object.entries(slotDefaults))}}`,
    ...variants.map(([variant, row]) =>
      variantRule(`.${colorClass}[${variantAttribute}="${variant}"]`, row.palette),
    ),
    ...variants.map(([variant, row]) =>
      variantRule(`.${shadeClass}[${variantAttribute}="${variant}"]`, row.color),
    ),
  ];
  return rules.join("\n");
}
