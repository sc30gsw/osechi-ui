import type * as Library from "#/packages/core/src/index.ts";

export const toolbarDefaults = {
  Toolbar: {
    loop: "true",
    orientation: '"horizontal"',
    variant: '"filled"',
    withBorder: "true",
  },
  ToolbarToggle: { component: '"button"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
