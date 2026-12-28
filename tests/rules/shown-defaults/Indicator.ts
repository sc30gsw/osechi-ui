import type * as Library from "#/packages/core/src/index.ts";

export const indicatorDefaults = {
  Indicator: { offset: "0", position: '"top-end"', showZero: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
