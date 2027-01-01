export const colorInputSectionId = "ink";

export const colorInputNames = {
  ink: "Ink",
  told: "What the ink was told",
  rgba: "Ink with an opacity",
  large: "Enlarge the ink",
  pickedOnly: "Ink only picked",
  readOnly: "Ink only to be read",
  plain: "Ink without its sections",
  held: "Ink held in place",
  border: "Border",
  borderArea: "Shade of the border",
  borderHue: "Hue of the border",
  shadow: "Shadow",
  area: "Shade of the ink",
  hue: "Hue of the ink",
  opacity: "Opacity of the ink",
  dropper: "Pick the ink from the screen",
} as const;

export const colorInputPortals = { ink: "ink-portal", shadow: "shadow-portal" } as const;

export const inkSwatches = ["#1864ab", "#2b8a3e", "#c92a2a"] as const;
