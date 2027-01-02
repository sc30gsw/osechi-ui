export const floatingWindowSectionId = "windows-that-float";

export const floatingWindowNames = {
  open: "Pin the packing list",
  corner: "To the corner",
  window: "Packing list",
  title: "Packing list, 3 nights",
  check: "Count again",
  place: "Where the list is",
  size: "How large the list is",
  handle: "Resize the list",
  card: "Card in the page",
} as const;

export const floatingWindowStart = { top: 260, left: 40 } as const;

export const floatingWindowOffset = 12;

export const floatingWindowDimensions = {
  initialWidth: 260,
  minWidth: 200,
  maxWidth: 420,
  initialHeight: 170,
  minHeight: 140,
  maxHeight: 320,
} as const;
