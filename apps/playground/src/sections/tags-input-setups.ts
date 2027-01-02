export const tagsInputSectionId = "tags-inputs";

export const tagsInputNames = {
  live: "Labels of the recipe",
  suggest: "Seasonings",
  mail: "Invited to dinner",
  form: "Allergies to send",
} as const;

export const tagsInputPortals = {
  live: "tags-input-live-portal",
  suggest: "tags-input-suggest-portal",
  mail: "tags-input-mail-portal",
  form: "tags-input-form-portal",
} as const;

export const tagsInputToggles = [
  "Refuse the labels",
  "Allow four labels at most",
  "Let a label be there twice",
  "Tell capitals apart",
  "End a label with a space",
  "Leave the text on the way out",
  "Let the labels be cleared",
  "Only show the labels",
  "Turn the labels off",
  "Keep the labels on one line",
  "Show two labels at most",
  "Draw my own labels",
  "Say a label is missing",
  "Enlarge the labels",
] as const;

export const tagsInputSuggestToggles = [
  "Find a seasoning by its first letters",
  "Mark the first seasoning",
  "Stay shut until pressed",
  "Write the seasonings in my way",
] as const;

export const shelves = Array.from({ length: 40 }, (_, place) => `Spice ${place + 1}`);
