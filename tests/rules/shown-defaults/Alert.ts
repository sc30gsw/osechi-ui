import type * as Library from "#/packages/core/src/index.ts";

export const alertDefaults = {
  Alert: { variant: '"light"', withCloseButton: "false" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
