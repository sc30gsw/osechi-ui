export const gridDetailsSectionId = "details-of-the-grids";

export const gridDetailsNames = {
  days: "The days of a grid",
  low: "Low",
  tall: "Tall",
  steps: "The steps of a grid",
  whole: "A step with no span",
  six: "A step of 6 columns",
  boxes: "The boxes of a simple grid",
} as const;

export const gridDetails = [
  "Widen the columns' gaps",
  "Put the low cell at the end",
  "Count 24 columns",
  "Let the boxes fill the row",
  "Make every row 80 pixels high",
] as const;
