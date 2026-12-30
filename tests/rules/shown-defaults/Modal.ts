import type * as Library from "#/packages/core/src/index.ts";

export const modalDefaults = {
  Modal: {
    closeOnClickOutside: "true",
    closeOnEscape: "true",
    keepMounted: "false",
    keepMountedMode: '"activity"',
    lockScroll: "true",
    returnFocus: "true",
    stickyFooter: "true",
    stickyHeader: "true",
    trapFocus: "true",
    withCloseButton: "true",
    withOverlay: "true",
    withinPortal: "true",
  },
  ModalCloseButton: { variant: '"transparent"' },
  ModalRoot: {
    closeOnClickOutside: "true",
    closeOnEscape: "true",
    keepMounted: "false",
    keepMountedMode: '"activity"',
    lockScroll: "true",
    returnFocus: "true",
    stickyFooter: "true",
    stickyHeader: "true",
    trapFocus: "true",
    withinPortal: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
