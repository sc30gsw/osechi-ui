export const sliderSectionId = "brewing";

export const sliderNames = {
  water: "Water temperature",
  told: "What the app was told",
  settings: "How the temperature is chosen",
  onlyMarks: "Only the marks",
  inverted: "Fill the other side",
  locked: "Kettle is off",
  taste: "Taste",
  strength: "Strength",
  tin: "Tin size",
  order: "Order the tin",
  ordered: "What was ordered",
} as const;

export const firstWater = 80;

export const waterMarks = [
  { value: 60, label: "Gyokuro" },
  { value: 80, label: "Sencha" },
  { value: 95, label: "Hojicha" },
] as const;

export const gramsOf = (power: number) => 25 * 2 ** power;
