export const fieldDetailsSectionId = "details-of-a-field";

export const fieldNames = {
  price: "Price",
  hint: "Without tax",
  error: "Enter a price",
  success: "The price is fair",
  unit: "The unit of the price",
  note: "The note under the discount",
  frame: "The frame around the price",
  bare: "A field that describes itself",
  bareLabel: "Its wrapper does not name it",
  clear: "Clear the price",
  sizes: "Sizes",
  notes: "Notes",
  noteCount: "Up to 200 characters",
} as const;

export const fieldSettings = [
  "Require it",
  "Hide the asterisk",
  "Name it with a div",
  "Put the messages first",
  "Frame the field",
  "Enlarge the texts",
  "Round it",
  "Widen both sides",
  "Let the sign take the press",
  "Make it ten characters wide",
  "Load at the left",
  "Load with dots",
  "Show the error",
  "Show the success",
  "Enlarge the message",
  "Keep the message off the field",
] as const;

export const contentSettings = [
  "Keep the sizes in one block",
  "Let the note take the press",
] as const;

export const clearButtonSettings = [
  "Turn the clear button off",
  "Enlarge the clear button",
  "Give the clear button no surface",
] as const;
