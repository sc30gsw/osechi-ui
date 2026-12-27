import type * as Library from "#/packages/core/src/index.ts";

export const scrollAreaDefaults = {
  ScrollArea: { scrollHideDelay: "1000", type: '"hover"', scrollbars: '"xy"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
