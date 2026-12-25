import type * as Library from "#/packages/core/src/index.ts";

export const iconButtonDefaults = {
  IconButton: { component: '"button"', variant: '"filled"' },
  IconButtonGroup: { borderWidth: "1", orientation: '"horizontal"' },
  IconButtonGroupSection: { variant: '"default"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
