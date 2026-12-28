export const semiCircleProgressSectionId = "semi-circle-progress-drawing";

export const semiCircleProgressToggles = [
  "Fill 80%",
  "Empty at 0",
  "Hang down",
  "Fill from the right",
  "Label in the middle",
  "Thick stroke",
  "Larger",
  "Own colours",
  "Move for 800 ms",
  "Decoration only",
] as const;

export type SemiCircleProgressToggle = (typeof semiCircleProgressToggles)[number];
