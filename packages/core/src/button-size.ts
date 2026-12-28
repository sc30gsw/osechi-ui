import type { ScaleKey, ScaleValue } from "#/src/style-props.ts";

type SizeLengths = {
  readonly height: ScaleValue<"control-height">;
  readonly paddingX: ScaleValue<"control-padding">;
  readonly fontSize: ScaleValue<"font-size">;
};

const compactSizes = {
  "compact-xs": { height: 28, paddingX: 7, fontSize: "sm" },
  "compact-sm": { height: 32, paddingX: 8, fontSize: "sm" },
  "compact-md": { height: 36, paddingX: 10, fontSize: "md" },
  "compact-lg": { height: 40, paddingX: 12, fontSize: "lg" },
  "compact-xl": { height: 48, paddingX: 14, fontSize: "xl" },
} as const satisfies Record<string, SizeLengths>;

type CompactSize = keyof typeof compactSizes;

export type ButtonSize = ScaleValue<"control-height"> | CompactSize;

function isCompactSize(size: ButtonSize): size is CompactSize {
  return Object.hasOwn(compactSizes, size);
}

export function buttonSizeLengths(size: ButtonSize | null | undefined): Partial<SizeLengths> {
  if (size === null || size === undefined) return {};
  if (isCompactSize(size)) return compactSizes[size];
  return { height: size, paddingX: size, fontSize: size === "xs" ? "sm" : size };
}

const inputPrefix = "input-";

type InputSize = `${typeof inputPrefix}${ScaleKey<"control-height">}`;

export type IconButtonSize = ScaleValue<"control-height"> | InputSize;

export function iconButtonSizeLengths(
  size: IconButtonSize | null | undefined,
): Partial<SizeLengths> {
  return buttonSizeLengths(
    typeof size === "string" && size.startsWith(inputPrefix)
      ? size.slice(inputPrefix.length)
      : size,
  );
}
