import { isRecord } from "#/src/box-mod.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { isWritableValue } from "#/src/css-syntax.ts";
import type { Scale } from "#/src/style-prop-table.ts";
import { tokens } from "#/src/tokens.stylex.ts";

export const scaleOfThemeKey = {
  spacing: "spacing",
  radius: "radius",
  fontSizes: "font-size",
  lineHeights: "line-height",
  shadows: "shadow",
} as const satisfies Record<string, Scale>;

export type ThemeKey = keyof typeof scaleOfThemeKey;

const sizeName = /^[\w-]+$/;

function isThemeKey(key: string): key is ThemeKey {
  return Object.hasOwn(scaleOfThemeKey, key);
}

function scaleToken(scale: Scale, size: string): `--osechi-${string}` {
  return `--osechi-${scale}-${size}`;
}

export function scaleDeclarationsOf(theme: OsechiTheme): string[] {
  return Object.entries(theme).flatMap(([key, sizes]) => {
    if (!isThemeKey(key) || !isRecord(sizes)) return [];
    return Object.entries(sizes).flatMap(([size, value]) =>
      sizeName.test(size) && isWritableValue(value)
        ? [`${scaleToken(scaleOfThemeKey[key], size)}:${value};`]
        : [],
    );
  });
}

function namesASizeOf(theme: OsechiTheme, scale: Scale, size: string): boolean {
  return Object.entries(scaleOfThemeKey).some(([key, each]) => {
    if (each !== scale || !isThemeKey(key)) return false;
    const sizes: unknown = theme[key];
    return isRecord(sizes) && Object.hasOwn(sizes, size) && isWritableValue(sizes[size]);
  });
}

export function tokenOf(scale: Scale, size: string, theme: OsechiTheme): string | undefined {
  const token = scaleToken(scale, size);
  return Object.hasOwn(tokens, token) || (sizeName.test(size) && namesASizeOf(theme, scale, size))
    ? token
    : undefined;
}
