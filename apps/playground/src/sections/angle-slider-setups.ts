export const angleSliderSectionId = "wind";

export const angleSliderNames = {
  wind: "Direction of the wind",
  told: "What the wind app was told",
  points: "Only the eight points",
  long: "Long thumb",
  bare: "No number",
  readOnly: "Read-only wind",
  disabled: "Disabled wind",
  sail: "Angle of the sail",
  sent: "What the sail form sends",
} as const;

export const firstWind = 45;

export const sail = { field: "sail", first: 90, step: 5, largeStep: 45 } as const;

export const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"].map((label, at) => ({
  value: at * 45,
  label,
}));
