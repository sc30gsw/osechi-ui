import type * as Library from "#/packages/core/src/index.ts";

export const blockquoteDefaults = {
  Blockquote: { color: '"primary"', iconPosition: '"start"', iconSize: "24" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
