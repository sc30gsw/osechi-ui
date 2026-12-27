import type { ModalOverlayProps, ModalProps, ModalRootProps } from "@osechi/core";

export const modalLooks = {
  "Below the top": { yOffset: 40 },
  "Close to the edges": { xOffset: 4 },
  "Wide padding": { padding: 40 },
  "Small shadow": { shadow: "sm" },
  "Slow slide": { transitionProps: { transition: "slide-up", duration: 1000 } },
  "Round Close button": { closeButtonProps: { radius: "xl", size: "lg" } },
} as const satisfies Record<string, Partial<ModalProps>>;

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
} as const satisfies Record<string, Partial<ModalRootProps>>;

export const modalPartsOverlays = {
  "Dark overlay": { backgroundOpacity: 0.9 },
  "Blurred overlay": { blur: 8 },
} as const satisfies Record<string, ModalOverlayProps>;
