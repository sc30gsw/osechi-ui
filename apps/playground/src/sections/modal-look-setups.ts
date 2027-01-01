import type {
  ModalCloseButtonProps,
  ModalContentProps,
  ModalOverlayProps,
  ModalProps,
  ModalRootProps,
} from "@osechi/core";

export const modalLooks = {
  "Below the top": { yOffset: 40 },
  "Close to the edges": { xOffset: 4 },
  "Wide padding": { padding: 40 },
  "Small shadow": { shadow: "sm" },
  "Slow slide": { transitionProps: { transition: "slide-up", duration: 1000 } },
  "Round Close button": { closeButtonProps: { radius: "xl", size: "lg" } },
} as const satisfies Record<string, Partial<ModalProps>>;

export const modalTermsRoots = {
  "Header scrolls away": { stickyHeader: false },
  "Footer scrolls away": { stickyFooter: false },
} as const satisfies Record<string, Partial<ModalRootProps>>;

export const modalPartsRoots = {
  "Stays on Escape": { closeOnEscape: false },
  "Stays on a press outside": { closeOnClickOutside: false },
  "Lets focus leave": { trapFocus: false },
  "Leaves focus": { returnFocus: false },
  "Page scrolls": { lockScroll: false },
  Centered: { centered: true },
  "Full screen": { fullScreen: true },
  "Below the top": { yOffset: 40, xOffset: 40 },
  "Wide padding": { padding: 40 },
  "Large shadow": { shadow: "xl" },
  "Slow slide": { transitionProps: { transition: "slide-up", duration: 1000 } },
  "In its section": { withinPortal: false },
  "Closed by display": { keepMountedMode: "display-none" },
  "Round corners": { radius: 48 },
} as const satisfies Record<string, Partial<ModalRootProps>>;

export const modalPartsOverlays = {
  "Dark overlay": { backgroundOpacity: 0.9 },
  "Blurred overlay": { blur: 8 },
  "Gradient overlay": {
    gradient: "linear-gradient(45deg, rgb(20 20 60 / 80%), rgb(120 20 90 / 80%))",
  },
  "Overlay text in the middle": { center: true },
  "Overlay on its own level": { zIndex: 500 },
  "Round overlay": { radius: 48 },
  "Slow overlay": { transitionProps: { duration: 1000 } },
} as const satisfies Record<string, ModalOverlayProps>;

export const modalPartsContents = {
  "Small corners": { radius: "sm" },
  "Small shadow": { shadow: "sm" },
  "Slow pop": { transitionProps: { transition: "pop", duration: 1000 } },
} as const satisfies Record<string, Partial<ModalContentProps>>;

export const modalPartsCloseButtons = {
  "Square Close button": { radius: 0 },
  "Large Close icon": { iconSize: 32 },
  "Own Close icon": { icon: "×" },
  "Close button waits": { disabled: true },
} as const satisfies Record<string, Partial<ModalCloseButtonProps>>;
