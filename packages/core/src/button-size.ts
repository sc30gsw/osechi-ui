import type { ScaleKey, ScaleValue } from "#/src/style-props.ts";

type SizeLengths = {
  readonly height: ScaleValue<"control-height">;
  readonly paddingX: ScaleValue<"control-padding">;
  readonly fontSize: ScaleValue<"font-size">;
};

const compactSizes = {
  "compact-xs": { height: "1.75rem", paddingX: "0.4375rem", fontSize: "sm" },
  "compact-sm": { height: "2rem", paddingX: "0.5rem", fontSize: "sm" },
  "compact-md": { height: "2.25rem", paddingX: "0.625rem", fontSize: "md" },
  "compact-lg": { height: "2.5rem", paddingX: "0.75rem", fontSize: "lg" },
  "compact-xl": { height: "3rem", paddingX: "0.875rem", fontSize: "xl" },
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
