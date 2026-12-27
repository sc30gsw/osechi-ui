export const pinInputSectionId = "pin-inputs";

export const pinInputNames = {
  live: "Sign-in code",
  form: "Voucher",
} as const;

export const digitName = (index: number) => `Digit ${index + 1}`;

export const pinInputToggles = [
  "Refuse every change",
  "Turn the code off",
  "Only show the code",
  "Show the error",
  "Show the success",
  "Hide the characters",
  "Fill the cells",
  "Enlarge the cells",
  "Widen the gaps",
  "Keep the focus still",
] as const;
