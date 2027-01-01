export const comboboxPopoverSectionId = "combobox-popovers";

export const roomsButtonId = "book-the-rooms";

export const comboboxPopoverNames = {
  labels: "Issue labels",
  plan: "Billing plan",
  rooms: "Meeting rooms",
  reviewer: "Reviewer",
} as const;

export const comboboxPopoverPortals = {
  labels: "combobox-popover-labels-portal",
  plan: "combobox-popover-plan-portal",
  rooms: "combobox-popover-rooms-portal",
  reviewer: "combobox-popover-reviewer-portal",
} as const;

export const comboboxPopoverToggles = [
  "Refuse the labels",
  "Line the labels up",
  "Tick the labels at the end",
  "Drop the search",
  "Keep a plan chosen",
  "Mark the first plan",
  "Write the plans with a price",
  "Let the rooms scroll with the list",
  "Tick the rooms",
] as const;

export const issueLabels = ["Bug", "Feature request", "Good first issue", "Question"];

export const rooms = Array.from({ length: 30 }, (_, index) => `Room ${index + 1}`);
