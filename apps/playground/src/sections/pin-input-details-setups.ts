export const pinDetailsSectionId = "details-of-a-pin-input";

export const pinDetailsNames = {
  ask: "Ask for the code",
  group: "Code from the message",
  cell: "Digit of the code",
  first: "Go to the first cell",
  form: "code-form",
  hidden: "code-value",
  send: "Check the code",
  offered: "one-time-code",
} as const;

export const pinDetailsSettings = [
  "Show a dash in each cell",
  "Square the cells",
  "Offer the code of a message",
  "Show the telephone keys",
  "Make the cells passwords",
] as const;
