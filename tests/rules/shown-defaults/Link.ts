import type * as Library from "#/packages/core/src/index.ts";

export const linkDefaults = {
  Link: { component: '"a"', underline: '"always"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
