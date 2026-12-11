import type { ButtonProps, OsechiTheme, TransitionName } from "@osechi/core";

export const sizeRadiusMotionSection = "Size, radius and motion";

export const sizeRadiusMotionValues = {
  href: "#size-radius-motion",
  themedId: "size-radius-motion-themed",
  defaultRadius: "xs",
  ownRadius: "xl",
  transition: "fade",
  duration: 400,
} as const satisfies {
  href: string;
  themedId: string;
  defaultRadius: OsechiTheme["defaultRadius"];
  ownRadius: ButtonProps["radius"];
  transition: TransitionName;
  duration: number;
};

export const sizeRadiusMotionNames = {
  link: "Size, radius and motion",
  height: "At the default height",
  themedRadius: "At the theme's default radius",
  ownRadius: "At its own radius",
  toggle: "Toggle the panel",
  panel: "A panel that fades",
};
