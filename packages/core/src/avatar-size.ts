import type { ScaleValue } from "#/src/style-props.ts";

type SizeLengths = {
  readonly size: number | (string & {});
  readonly fontSize: ScaleValue<"font-size">;
};

const avatarSizes = {
  xs: { size: "1.5rem", fontSize: "0.625rem" },
  sm: { size: "2rem", fontSize: "xs" },
  md: { size: "2.5rem", fontSize: "sm" },
  lg: { size: "3rem", fontSize: "md" },
  xl: { size: "3.5rem", fontSize: "lg" },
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
