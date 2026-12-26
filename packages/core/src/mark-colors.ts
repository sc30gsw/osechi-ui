import { contrastingText } from "#/src/color-rules.ts";
import { paletteToken, parseColor, perScheme, type Shade } from "#/src/color-table.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { declarable } from "#/src/css-syntax.ts";
import { isPaletteOf } from "#/src/theme-palettes.ts";

export const defaultMarkColor = "yellow";

const shadeIn = { light: "2", dark: "5" } as const satisfies Record<string, Shade>;

export function markColorIn(
  scheme: keyof typeof shadeIn,
  color: string | undefined,
  theme: OsechiTheme,
): string {
  const written = declarable(color) ?? defaultMarkColor;
  const parsed = parseColor(written, isPaletteOf(theme));
  if (parsed === undefined) return written;
  return parsed.kind === "palette"
    ? `var(${paletteToken(parsed.palette, shadeIn[scheme])})`
    : parsed.value;
}

export const markBackground = perScheme("var(--mark-bg-light)", "var(--mark-bg-dark)");

const encodedPage = perScheme("0.963", "0.07");

export const markText = contrastingText("var(--mark-bg)", encodedPage);
