import type * as Library from "#/packages/core/src/index.ts";

export const dataListDefaults = {
  DataList: { orientation: '"horizontal"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
