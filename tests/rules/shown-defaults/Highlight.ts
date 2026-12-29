import type * as Library from "#/packages/core/src/index.ts";

export const highlightDefaults = {
  Highlight: {
    accentInsensitive: "true",
    caseInsensitive: "true",
    color: '"yellow"',
    wholeWord: "false",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
