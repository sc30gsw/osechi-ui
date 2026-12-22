import type { ButtonProps, OsechiTheme, TransitionName, TransitionProps } from "@osechi/core";

export const sizeRadiusMotionSection = "Size, radius and motion";

export const sizeRadiusMotionValues = {
  href: "#size-radius-motion",
  themedId: "size-radius-motion-themed",
  defaultRadius: "xs",
  ownRadius: "xl",
  transition: "fade",
  duration: 400,
  waiting: { transition: "slide-right", duration: 400, exitDuration: 0, exitDelay: 1500 },
} as const satisfies {
  href: string;
  themedId: string;
  defaultRadius: OsechiTheme["defaultRadius"];
  ownRadius: ButtonProps["radius"];
  transition: TransitionName;
  duration: number;
  waiting: Pick<TransitionProps, "transition" | "duration" | "exitDuration" | "exitDelay">;
};

export const sizeRadiusMotionNames = {
  link: "Size, radius and motion",
  height: "At the default height",
  themedRadius: "At the theme's default radius",
  ownRadius: "At its own radius",
  toggle: "Toggle the panel",
  panel: "A panel that fades",
  waitingPanel: "A panel that waits, then goes at once",
  noHandler: "no handler so far",
};

export const lastHandler = (name: string) => `Last handler of the panel that waits: ${name}`;
