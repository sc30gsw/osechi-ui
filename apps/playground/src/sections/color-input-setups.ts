export const colorInputSectionId = "text-color";

export const colorInputNames = {
  ink: "Text color",
  told: "What the text color was told",
  rgba: "Text color with an opacity",
  large: "Enlarge the text color",
  pickedOnly: "Text color only picked",
  readOnly: "Text color only to be read",
  plain: "Text color without its sections",
  held: "Text color held in place",
  border: "Border color",
  borderArea: "Shade of the border",
  borderHue: "Hue of the border",
  shadow: "Shadow color",
  area: "Shade of the text color",
  hue: "Hue of the text color",
  opacity: "Opacity of the text color",
  dropper: "Pick the text color from the screen",
} as const;

export const colorInputPortals = {
  picker: "text-color-portal",
  swatches: "shadow-color-portal",
} as const;

export const inkSwatches = ["#1864ab", "#2b8a3e", "#c92a2a"] as const;
