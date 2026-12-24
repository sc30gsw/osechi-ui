export const titleSectionId = "title-props";

export const themedHeadings = {
  fontFamily: "Georgia, serif",
  fontWeight: "400",
  sizes: { h1: { fontSize: "1.75rem", lineHeight: "1.5" } },
} as const;

export const titleToggles = [
  "Order 3",
  "Size h4",
  "Size 48",
  "Clamp to one line",
  "Balance the lines",
  "Theme the headings",
] as const;

export type TitleToggle = (typeof titleToggles)[number];
