import type * as Library from "#/packages/core/src/index.ts";

export const menubarDefaults = {
  Menubar: { loop: "true", position: '"bottom-start"', trigger: '"click"' },
  MenubarMenu: { menuItemTabIndex: "-1", trapFocus: "false" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
