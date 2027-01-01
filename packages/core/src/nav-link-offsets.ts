import { isNamedSize } from "#/src/named-size.ts";

export const childrenOffsets = { xs: 24, sm: 28, md: 32, lg: 36, xl: 40 } as const;

export type NamedNavLinkSize = keyof typeof childrenOffsets;

export function isNamedNavLinkSize(size: string | number | undefined): size is NamedNavLinkSize {
  return isNamedSize(size);
}
