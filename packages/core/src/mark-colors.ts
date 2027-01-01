import { contrastingText } from "#/src/color-rules.ts";
import { paletteToken, parseColor, perScheme, type Shade, solidShade } from "#/src/color-table.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { declarable } from "#/src/css-syntax.ts";
import { isMonochromeIn, shadeCountsOf } from "#/src/theme-palettes.ts";

export const defaultMarkColor = "yellow";

const shadeOf = (palette: string, shade: Shade): string => `var(${paletteToken(palette, shade)})`;

const paintIn = {
  light: (palette: string) => shadeOf(palette, "2"),
  dark: (palette: string) => `oklch(from ${shadeOf(palette, "6")} l c h / 0.28)`,
} as const;

export function markColorIn(
  scheme: keyof typeof paintIn,
  color: string | undefined,
  theme: OsechiTheme,
): string {
  const written = declarable(color) ?? defaultMarkColor;
  const parsed = parseColor(written, shadeCountsOf(theme));
  if (parsed === undefined) return written;
  if (parsed.kind !== "palette") return parsed.value;
  return isMonochromeIn(scheme, parsed.palette, theme)
    ? shadeOf(parsed.palette, solidShade)
    : paintIn[scheme](parsed.palette);
}

const encodedPage = perScheme("0.963", "0.07");

export const markText = contrastingText("var(--mark-bg)", encodedPage);

const textOnCode = contrastingText("var(--code-bg)", encodedPage);

export function codeTextOn(color: string | undefined, theme: OsechiTheme): string | undefined {
  const parsed = parseColor(color, shadeCountsOf(theme));
  if (parsed === undefined || !("palette" in parsed)) return undefined;
  return isMonochromeIn("light", parsed.palette, theme) ||
    isMonochromeIn("dark", parsed.palette, theme)
    ? textOnCode
    : undefined;
}
