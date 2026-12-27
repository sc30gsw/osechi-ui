import { isRecord } from "#/src/box-mod.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { isWritableValue } from "#/src/css-syntax.ts";
import type { Scale } from "#/src/style-prop-table.ts";
import { tokenDefaults } from "#/src/token-defaults.ts";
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

export function isSizeName(name: string): boolean {
  return sizeName.test(name);
}

function isThemeKey(key: string): key is ThemeKey {
  return Object.hasOwn(scaleOfThemeKey, key);
}

function scaleToken(scale: Scale, size: string): `--osechi-${string}` {
  return `--osechi-${scale}-${size}`;
}

export function writableScalesOf(theme: OsechiTheme): Pick<OsechiTheme, ThemeKey> {
  return Object.fromEntries(
    Object.entries(theme).flatMap(([key, sizes]) =>
      isThemeKey(key)
        ? [
            [
              key,
              isRecord(sizes)
                ? Object.fromEntries(Object.entries(sizes).filter(isWritableSize))
                : {},
            ],
          ]
        : [],
    ),
  );
}

function isWritableSize([size, value]: readonly [string, unknown]): boolean {
  return isSizeName(size) && isWritableValue(value);
}

function placeOf(scale: Scale): "everyScheme" | "perScheme" {
  return tokenDefaults.perScheme.some((declaration) =>
    declaration.startsWith(scaleToken(scale, "")),
  )
    ? "perScheme"
    : "everyScheme";
}

export function scaleDeclarationsOf(
  theme: OsechiTheme,
  place: ReturnType<typeof placeOf>,
): string[] {
  return Object.entries(writableScalesOf(theme)).flatMap(([key, sizes]) =>
    isThemeKey(key) && placeOf(scaleOfThemeKey[key]) === place
      ? Object.entries(sizes).map(
          ([size, value]) => `${scaleToken(scaleOfThemeKey[key], size)}:${value};`,
        )
      : [],
  );
}

function namesASizeOf(theme: OsechiTheme, scale: Scale, size: string): boolean {
  return Object.entries(scaleOfThemeKey).some(([key, each]) => {
    if (each !== scale || !isThemeKey(key)) return false;
    const sizes: unknown = theme[key];
    return isRecord(sizes) && Object.hasOwn(sizes, size) && isWritableSize([size, sizes[size]]);
  });
}

export function tokenOf(scale: Scale, size: string, theme: OsechiTheme): string | undefined {
  const token = scaleToken(scale, size);
  return Object.hasOwn(tokens, token) || namesASizeOf(theme, scale, size) ? token : undefined;
}
