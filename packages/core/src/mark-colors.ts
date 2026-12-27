import { contrastingText } from "#/src/color-rules.ts";
import { paletteToken, parseColor, perScheme, type Shade } from "#/src/color-table.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { declarable } from "#/src/css-syntax.ts";
import { shadeCountsOf } from "#/src/theme-palettes.ts";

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
  return parsed.kind === "palette" ? paintIn[scheme](parsed.palette) : parsed.value;
}

const encodedPage = perScheme("0.963", "0.07");

export const markText = contrastingText("var(--mark-bg)", encodedPage);
