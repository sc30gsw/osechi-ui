import type { PopoverProps } from "@osechi/core";

type Setup = Omit<PopoverProps, "children" | "opened" | "defaultOpened" | "onChange">;

export const popoverLooks = {
  "Moved both ways": { offset: { mainAxis: 24, crossAxis: 40 } },
  "Kept on its side": { middlewares: { flip: false, shift: false } },
  "Changes side while open": { preventPositionChangeWhenVisible: false },
  "Stays when out of view": { hideDetached: false },
  "Large shadow": { shadow: "xl" },
  "Small corners": { radius: "sm" },
  "As wide as its target": { width: "target" },
  "Large round arrow": { withArrow: true, arrowSize: 20, arrowRadius: 6 },
  "Arrow near the corner": { position: "bottom-start", withArrow: true, arrowOffset: 40 },
  "Arrow on the corner": { position: "bottom-start", withArrow: true, arrowPosition: "merge" },
  "Closed by display": { keepMounted: true, keepMountedMode: "display-none" },
  "Red blurred overlay": {
    withOverlay: true,
    overlayProps: { color: "rgb(255, 0, 0)", backgroundOpacity: 0.3, blur: 4 },
  },
  "Slow pop": { transitionProps: { transition: "pop", duration: 1000 } },
} as const satisfies Record<string, Setup>;

export const popoverAnswers = {
  "Stays on a press outside": { closeOnClickOutside: false },
  "Waits for the release outside": { clickOutsideEvents: ["mouseup"], clickOutsideCapture: true },
  "Stays on Escape": { closeOnEscape: false },
  "Without roles": { withRoles: false },
  "Holds focus": { trapFocus: true },
  "Gives focus back": { returnFocus: true },
  "Never opens": { disabled: true },
} as const satisfies Record<string, Setup>;
