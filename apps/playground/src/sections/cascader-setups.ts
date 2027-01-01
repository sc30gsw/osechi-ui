export const cascaderSectionId = "cascaders";

export const cascaderNames = {
  live: "Delivery area",
  search: "Shelf",
  form: "Department",
  started: "Desk",
} as const;

export const cascaderPortals = {
  live: "cascader-live-portal",
  search: "cascader-search-portal",
  form: "cascader-form-portal",
} as const;

export const cascaderToggles = [
  "Refuse the area",
  "Choose any level",
  "Close once chosen",
  "Keep the area chosen",
  "Open columns on hover",
  "Show two columns at most",
  "Let the area be cleared",
  "Show whole paths",
] as const;
