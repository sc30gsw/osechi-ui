import type * as Library from "#/packages/core/src/index.ts";

export const collapseDefaults = {
  Collapse: {
    animateOpacity: "true",
    keepMounted: "true",
    keepMountedMode: '"activity"',
    orientation: '"vertical"',
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
