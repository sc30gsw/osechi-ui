import type * as Library from "#/packages/core/src/index.ts";

export const progressDefaults = {
  Progress: { value: "0" },
  ProgressSection: { withAria: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
