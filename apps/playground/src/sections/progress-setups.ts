export const progressSectionId = "progress";

export const progressToggles = [
  "Fill 80%",
  "Striped",
  "Animated",
  "Large",
  "Small corners",
  "Green",
  "White text",
  "Slow",
  "Vertical",
  "Right to left",
] as const;

export type ProgressToggle = (typeof progressToggles)[number];
