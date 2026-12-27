export const pinInputSettingsSectionId = "pin-input-settings";

export const pinInputSettingsNames = {
  live: "Bank code",
  late: "Late code",
  latePlace: "Show a code with the focus",
} as const;

export const pinInputSettingsToggles = [
  "Offer no code from a message",
  "Use the phone's dial pad",
  "Ask for a decimal keyboard",
  "Show a mark in empty cells",
  "Name every cell",
] as const;
