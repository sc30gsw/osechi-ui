import type * as Library from "#/packages/core/src/index.ts";

export const aspectRatioDefaults = {
  AspectRatio: { ratio: "1" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
