export const inputPartsSectionId = "input-parts";

export const inputPartsNames = {
  live: "Price",
  hint: "Without the tax",
  note: "Prices change on Monday",
  wrong: "Enter a number",
  right: "That is a fair price",
  themed: "Themed field",
  own: "Field with its own size",
  tags: "Tags",
  container: "Around the field",
  city: "City",
} as const;

export const inputPartsToggles = [
  "Widen the left section",
  "Tint the right section",
  "Put a note in the field's foot",
  "Load at the left",
  "Load at the right",
  "Change the loader",
  "Show the error",
  "Show the success",
  "Hide the error's colours",
  "Hide the success's colours",
  "Put the hint last",
  "Wrap the field",
  "Mark it with an asterisk",
  "Name it with a div",
] as const;

export const firstTags = ["tea", "coffee"] as const;

export const cities = ["Kobe", "Nara", "Uji"] as const;
