import type * as Library from "#/packages/core/src/index.ts";

export const loaderDefaults = {
  Loader: { type: '"oval"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
