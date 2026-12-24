import type * as Library from "#/packages/core/src/index.ts";

export const progressDefaults = {
  ProgressSection: { color: '"primary"', withAria: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
