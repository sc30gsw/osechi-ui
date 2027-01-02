import type * as Library from "#/packages/core/src/index.ts";

export const mentionDefaults = {
  Mention: { trigger: '"@"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
