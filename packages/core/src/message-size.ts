import { cssValue, type ScaleValue } from "#/src/style-props.ts";

const fontSizeRow = { kind: "length", scale: "font-size" } as const;

export function messageSize(
  size: ScaleValue<"font-size"> | number | null | undefined,
): string | undefined {
  const written = size === null || size === undefined ? undefined : cssValue(fontSizeRow, size);
  return written === undefined ? undefined : `calc(${written} - 0.125rem)`;
}
