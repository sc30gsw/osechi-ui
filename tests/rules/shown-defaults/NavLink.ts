import type * as Library from "#/packages/core/src/index.ts";

export const navLinkDefaults = {
  NavLink: { keepMounted: "true", variant: '"light"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
