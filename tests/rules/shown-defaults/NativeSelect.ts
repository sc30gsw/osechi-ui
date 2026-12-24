import type * as Library from "#/packages/core/src/index.ts";

export const nativeSelectDefaults = {
  NativeSelect: {
    rightSectionPointerEvents: '"none"',
    size: '"sm"',
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
