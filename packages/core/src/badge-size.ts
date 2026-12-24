import type { ScaleValue } from "#/src/style-props.ts";

type SizeLengths = {
  readonly height: number | (string & {});
  readonly paddingX: number | (string & {});
  readonly fontSize: ScaleValue<"font-size">;
};

const badgeSizes = {
  xs: { height: "1rem", paddingX: "0.25rem", fontSize: "0.625rem" },
  sm: { height: "1.25rem", paddingX: "0.25rem", fontSize: "xs" },
  md: { height: "1.5rem", paddingX: "0.5rem", fontSize: "xs" },
  lg: { height: "1.75rem", paddingX: "0.75rem", fontSize: "sm" },
  xl: { height: "2rem", paddingX: "1rem", fontSize: "md" },
} as const satisfies Record<string, SizeLengths>;

type NamedSize = keyof typeof badgeSizes;

export type BadgeSize = NamedSize | number | (string & {});

function isNamedSize(size: BadgeSize): size is NamedSize {
  return Object.hasOwn(badgeSizes, size);
}

export function badgeSizeLengths(size: BadgeSize | null | undefined): Partial<SizeLengths> {
  if (size === null || size === undefined) return {};
  return isNamedSize(size) ? badgeSizes[size] : { height: size, paddingX: size, fontSize: size };
}
