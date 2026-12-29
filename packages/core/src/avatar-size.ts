import type { ScaleValue } from "#/src/style-props.ts";

type SizeLengths = {
  readonly size: number | (string & {});
  readonly fontSize: ScaleValue<"font-size">;
};

const avatarSizes = {
  xs: { size: 24, fontSize: 10 },
  sm: { size: 32, fontSize: "xs" },
  md: { size: 40, fontSize: "sm" },
  lg: { size: 48, fontSize: "md" },
  xl: { size: 56, fontSize: "lg" },
} as const satisfies Record<string, SizeLengths>;

type NamedSize = keyof typeof avatarSizes;

export type AvatarSize = NamedSize | number | (string & {});

function isNamedSize(size: AvatarSize): size is NamedSize {
  return Object.hasOwn(avatarSizes, size);
}

export function avatarSizeLengths(size: AvatarSize | null | undefined): Partial<SizeLengths> {
  if (size === null || size === undefined) return {};
  return isNamedSize(size)
    ? avatarSizes[size]
    : { size, fontSize: "calc(var(--avatar-size) / 2.5)" };
}
