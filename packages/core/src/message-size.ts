import type { OsechiTheme } from "#/src/create-theme.ts";
import { remOf } from "#/src/scale.ts";
import { cssValue, type ScaleValue } from "#/src/style-props.ts";

const fontSizeRow = { kind: "length", scale: "font-size" } as const;

export function messageSize(
  size: ScaleValue<"font-size"> | number | null | undefined,
  theme: OsechiTheme,
): string | undefined {
  const written =
    size === null || size === undefined ? undefined : cssValue(fontSizeRow, size, theme);
  return written === undefined ? undefined : `calc(${written} - ${remOf(2)})`;
}
