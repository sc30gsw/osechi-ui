export const sliderSectionId = "brewing";

export const sliderNames = {
  thin: "thin",
  water: "Water temperature",
  told: "What the app was told",
  taste: "Taste",
  strength: "Strength",
  pot: "Water in the pot",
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
