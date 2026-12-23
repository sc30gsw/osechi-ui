import type * as Library from "#/packages/core/src/index.ts";

export const modalDefaults = {
  Modal: {
    closeOnClickOutside: "true",
    closeOnEscape: "true",
    keepMounted: "false",
    keepMountedMode: '"activity"',
    lockScroll: "true",
    returnFocus: "true",
    trapFocus: "true",
    withCloseButton: "true",
    withOverlay: "true",
    withinPortal: "false",
  },
  ModalRoot: {
    closeOnClickOutside: "true",
    closeOnEscape: "true",
    keepMounted: "false",
    keepMountedMode: '"activity"',
    lockScroll: "true",
    returnFocus: "true",
    trapFocus: "true",
    withinPortal: "false",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
