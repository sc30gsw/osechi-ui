import type * as Library from "#/packages/core/src/index.ts";

export const tabsDefaults = {
  Tabs: {
    activateTabWithKeyboard: "true",
    allowTabDeactivation: "false",
    inverted: "false",
    keepMounted: "true",
    keepMountedMode: '"activity"',
    loop: "true",
    placement: '"left"',
    variant: '"default"',
  },
  TabsTab: { component: '"button"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
