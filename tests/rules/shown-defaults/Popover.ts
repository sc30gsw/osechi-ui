import type * as Library from "#/packages/core/src/index.ts";

export const popoverDefaults = {
  Popover: {
    arrowOffset: "24",
    arrowPosition: '"side"',
    arrowRadius: "0",
    arrowSize: "7",
    clickOutsideCapture: "false",
    closeOnClickOutside: "true",
    closeOnEscape: "true",
    disabled: "false",
    hideDetached: "true",
    keepMounted: "false",
    keepMountedMode: '"activity"',
    offset: "8",
    position: '"bottom"',
    preventPositionChangeWhenVisible: "true",
    returnFocus: "false",
    trapFocus: "false",
    width: '"max-content"',
    withArrow: "false",
    withOverlay: "false",
    withRoles: "true",
    withinPortal: "true",
    zIndex: "300",
  },
  PopoverTarget: { popupType: '"dialog"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
