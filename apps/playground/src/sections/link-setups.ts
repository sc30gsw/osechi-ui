export const linkSectionId = "link-props";

export const linkUnderlines = ["always", "hover", "not-hover", "never"] as const;

export const linkToggles = [
  "Size xl",
  "Gradient",
  "Clamp to one line",
  "Inherit from the box",
] as const;

export type LinkToggle = (typeof linkToggles)[number];
