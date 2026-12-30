export const headlessSectionId = "headless-parts";

export const headlessLooks = {
  library: "The library's look",
  none: "No look",
  own: "The app's own look",
} as const;

export type HeadlessLook = keyof typeof headlessLooks;

export const headlessPanelId = "headless-panel";

export const headlessTabs = {
  opened: { name: "Summary", panel: "The panel of the summary" },
  other: { name: "Delivery", panel: "The panel of the delivery" },
} as const;
