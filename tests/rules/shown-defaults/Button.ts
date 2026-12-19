import type * as Library from "#/packages/core/src/index.ts";

export const buttonDefaults = {
  Button: { component: '"button"', variant: '"filled"' },
  ButtonGroup: { borderWidth: "1", orientation: '"horizontal"' },
  ButtonGroupSection: { variant: '"default"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
