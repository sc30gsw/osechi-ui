import type * as Library from "#/packages/core/src/index.ts";

export const appShellDefaults = {
  AppShell: {
    layout: '"default"',
    mode: '"fixed"',
    transitionDuration: "200",
    withBorder: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
