import type * as Library from "#/packages/core/src/index.ts";

export const menuDefaults = {
  Menu: {
    alignItemsLabels: '"with-indicators"',
    closeDelay: "100",
    closeOnItemClick: "true",
    disabled: "false",
    keepMounted: "false",
    loop: "true",
    menuItemTabIndex: "-1",
    openDelay: "0",
    returnFocus: "true",
    trapFocus: "true",
    trigger: '"click"',
    variant: '"default"',
    withInitialFocusPlaceholder: "true",
  },
  MenuItem: { component: '"button"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
