export const rangeSliderSectionId = "booking";

export const rangeSliderNames = {
  thin: "thin",
  cheapest: "Cheapest room",
  dearest: "Dearest room",
  told: "The prices the app was told",
  opens: "From",
  closes: "Until",
  floors: "Floors",
  rooms: "Bedrooms",
  search: "Find rooms",
  searched: "What was searched",
} as const;

export const firstPrices = [40, 120] as const;

export const slots = [
  { value: 9, label: "9:00" },
  { value: 12, label: "Noon" },
  { value: 15, label: "15:00" },
  { value: 18, label: "18:00" },
] as const;
