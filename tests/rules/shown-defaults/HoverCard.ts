import type * as Library from "#/packages/core/src/index.ts";

export const hoverCardDefaults = {
  HoverCard: {
    closeDelay: "150",
    closeOnClickOutside: "true",
    closeOnEscape: "true",
    initiallyOpened: "false",
    interactive: "false",
    openDelay: "0",
    returnFocus: "false",
    role: '"dialog"',
    withRoles: "true",
  },
  HoverCardGroup: { closeDelay: "0", openDelay: "0" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
