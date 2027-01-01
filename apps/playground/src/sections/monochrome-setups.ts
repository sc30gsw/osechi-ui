export const monochromeSectionId = "monochrome-parts";

export const monochromeSwitch = "Paint every part in monochrome";

export const monochromePanels = {
  buttons: "Buttons in every variant",
  controls: "Controls that a person turns on",
  signs: "Signs and text",
  places: "Places and progress",
} as const;

export const monochromeSchemes = ["light", "dark"] as const;

export const monochromePanelId = (
  panel: keyof typeof monochromePanels,
  scheme: (typeof monochromeSchemes)[number],
): string => `mono-${panel}-${scheme}`;
