import type { ScaleValue } from "#/src/style-props.ts";

type SizeLengths = {
  readonly height: number | (string & {});
  readonly paddingX: number | (string & {});
  readonly fontSize: ScaleValue<"font-size">;
};

const badgeSizes = {
  xs: { height: 16, paddingX: 4, fontSize: 10 },
  sm: { height: 20, paddingX: 4, fontSize: "xs" },
  md: { height: 24, paddingX: 8, fontSize: "xs" },
  lg: { height: 28, paddingX: 12, fontSize: "sm" },
  xl: { height: 32, paddingX: 16, fontSize: "md" },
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
