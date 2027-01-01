import {
  colorProperty,
  colorVariantTable,
  type ColorVariant,
  type ParsedColor,
  parseColor,
  primaryName,
  type ColourToken,
} from "#/src/color-table.ts";
import {
  getContrastColor,
  getGradient,
  getThemeColor,
  hoverColorOf,
} from "#/src/color-functions.ts";
import {
  colorDeclarations,
  type Declaration,
  paletteDeclarations,
  slotValue,
} from "#/src/color-rules.ts";
import { type ColorPropKey, type OsechiGradient, withoutContrast } from "#/src/colors.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { remOf } from "#/src/scale.ts";
import { shadeCountsOf } from "#/src/theme-palettes.ts";

const slots = {
  background: "--osechic-variant-background",
  hover: "--osechic-variant-hover",
  color: "--osechic-variant-color",
  border: "--osechic-variant-border",
  solid: "--osechic-shade-filled",
  deep: "--osechic-shade-9",
} as const;

export type Paint =
  | keyof typeof slots
  | "accent"
  | "line"
  | `line as wide as --${string}`
  | ColourToken
  | "transparent";

export type Paints = Readonly<
  Record<`--${string}`, Paint | ((variant: ColorVariant) => Paint | undefined)>
>;

export type Painted = Readonly<Partial<Record<ColorPropKey, unknown>>>;

const readsAProperty = /var\((--osechic-[\w-]+)\)/g;

function shadesOf(
  parsed: ParsedColor | undefined,
  { color, autoContrast }: Painted,
  theme: OsechiTheme,
): readonly Declaration[] {
  const contrast: Declaration = [
    "--osechic-shade-contrast",
    getContrastColor({
      color: parsed === undefined ? undefined : color,
      theme,
      autoContrast: typeof autoContrast === "boolean" ? autoContrast : undefined,
    }),
  ];
  if (parsed === undefined || parsed.kind === "palette") {
    return [
      ...paletteDeclarations(parsed?.palette ?? primaryName),
      [slots.solid, getThemeColor(parsed?.palette, theme)],
      ["--osechic-shade-filled-hover", hoverColorOf(parsed?.palette, theme)],
      contrast,
    ];
  }
  return [
    ...colorDeclarations(parsed.kind === "shade" ? parsed.palette : undefined),
    [slots.solid, parsed.value],
    [colorProperty, parsed.value],
    ...(withoutContrast(autoContrast, theme) ? [contrast] : []),
  ];
}

const accents: Partial<Record<ColorVariant, Paint>> = { light: "color", outline: "border" };

export function paintValues(
  paints: Paints,
  variant: ColorVariant,
  painted: Painted,
  theme: OsechiTheme,
): Readonly<Record<`--${string}`, string>> {
  const parsed = parseColor(painted.color, shadeCountsOf(theme));
  const row =
    colorVariantTable[variant][
      parsed === undefined || parsed.kind === "palette" ? "palette" : "color"
    ];
  const declared = new Map<string, string>([
    ...shadesOf(parsed, painted, theme),
    ...Object.entries(row).map(([slot, value]): Declaration => [slot, slotValue(value)]),
  ]);
  const resolved = (value: string): string =>
    value.replaceAll(readsAProperty, (whole, property: string) => {
      const found = declared.get(property);
      return found === undefined ? whole : resolved(found);
    });
  const written = (paint: Paint): string => {
    if (paint === "transparent") return paint;
    if (paint.startsWith("line")) {
      const [, width] = paint.split(" as wide as ");
      return `${width === undefined ? remOf(1) : `var(${width}, ${remOf(1)})`} solid ${written("border")}`;
    }
    if (paint === "accent") return written(accents[variant] ?? "background");
    if (paint === "background" && variant === "gradient") {
      return getGradient(painted.gradient as OsechiGradient | undefined, theme);
    }
    return resolved(`var(${paint.startsWith("--") ? paint : slots[paint as keyof typeof slots]})`);
  };
  return Object.fromEntries(
    Object.entries(paints).flatMap(([name, source]) => {
      const paint = typeof source === "function" ? source(variant) : source;
      return paint === undefined ? [] : [[name, written(paint)]];
    }),
  );
}
