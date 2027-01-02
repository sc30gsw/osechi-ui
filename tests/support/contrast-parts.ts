import {
  colorClass,
  type ColorVariant,
  type Palette,
  paletteClass,
  paletteToken,
  type Shade,
  shadeClass,
  variantAttribute,
} from "#/packages/core/src/color-table.ts";
import { colorSchemeAttribute, defaultColorScheme } from "#/packages/core/src/color-schemes.ts";
import { stableClass, stableClassPrefix } from "#/packages/core/src/stable-class.ts";

export const contrastFolder = "tests/support/contrast-exceptions";

type Scheme = "light" | "dark";
export type ContrastKind = "text" | "edge";

type ContrastException = {
  readonly foreground: string;
  readonly background: string;
  readonly scheme: Scheme;
  readonly kind: ContrastKind;
  readonly drawnIn: string;
  readonly checkedByAxe?: true;
};

export const bothSchemes: readonly Scheme[] = ["light", "dark"];
export const rootPart = "root";

export function inScheme(scheme: Scheme, part: string): string {
  const other = bothSchemes.find((each) => each !== scheme);
  const own = `[${colorSchemeAttribute}="${scheme}"]`;
  const theOther = `[${colorSchemeAttribute}="${other}"]`;
  const nearest = `${own} ${part}:not(${own} ${theOther} ${part})`;
  return scheme === defaultColorScheme ? `${part}:not(${theOther} ${part}), ${nearest}` : nearest;
}

export function variantPart(palette: Palette | undefined, variant: string): string {
  const named = palette === undefined ? colorClass : paletteClass(palette);
  return `.${named}[${variantAttribute}="${variant}"]:not(.${shadeClass})`;
}

export function componentPart(component: string, part: string, condition: string): string {
  const own = `.${stableClass(component, part)}`;
  return condition === "default" ? own : `${own}${condition}`;
}

const componentOfPart = new RegExp(`^\\.${stableClassPrefix}([A-Z]\\w*)-(?!${rootPart}\\b)`);

export function inPalette(palette: Palette, part: string): string {
  const painted = `.${paletteClass(palette)}:not(.${shadeClass})`;
  const component = componentOfPart.exec(part)?.[1];
  return component === undefined ? `${part}${painted}` : `${rootOf(component)}${painted} ${part}`;
}

export function rootOf(component: string): string {
  return componentPart(component, rootPart, "default");
}

export function excused(
  kind: ContrastKind,
  foreground: string,
  background: string,
  schemes: readonly Scheme[],
  part: string,
): ContrastException[] {
  return schemes.map((scheme) => ({
    foreground,
    background,
    scheme,
    kind,
    drawnIn: inScheme(scheme, part),
  }));
}

export const mutedTextOf = (component: string, part: string = rootPart): ContrastException[] =>
  excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart(component, part, "default"),
  ).map((exception) => ({ ...exception, checkedByAxe: true as const }));

export function inVariant(
  palette: Palette,
  variant: ColorVariant,
  pairs: readonly (readonly [foreground: Shade, background: Shade, schemes: readonly Scheme[]])[],
): ContrastException[] {
  const own = palette;
  return pairs.flatMap(([foreground, background, schemes]) =>
    excused(
      "text",
      paletteToken(own, foreground),
      paletteToken(own, background),
      schemes,
      variantPart(palette, variant),
    ),
  );
}

export const border = "--osechi-color-border";

export const filledEdgesOnThePage: readonly (readonly [Palette, readonly Scheme[]])[] = [
  ["gray", bothSchemes],
  ["green", ["light"]],
  ["lime", ["light"]],
  ["yellow", ["light"]],
];

export type PartContrast = {
  readonly exceptions?: readonly ContrastException[];
  readonly labels?: readonly string[];
  readonly labelsWhenFilled?: readonly string[];
  readonly labelsUnder?: { readonly condition: string; readonly labels: readonly string[] };
  readonly inactiveText?: readonly string[];
  readonly drawnOverAPart?: readonly {
    readonly component: string;
    readonly name: string;
    readonly part: string;
    readonly shownIn: string;
    readonly isText?: true;
  }[];
};
