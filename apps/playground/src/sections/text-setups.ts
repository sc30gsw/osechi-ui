export const textSectionId = "text-props";

export const textToggles = [
  "Size xl",
  "Cut at the end",
  "Cut at the start",
  "Clamp to two lines",
  "Inline",
  "Inherit from the box",
  "Gradient",
  "Balance the lines",
  "As a span",
] as const;

export type TextToggle = (typeof textToggles)[number];
