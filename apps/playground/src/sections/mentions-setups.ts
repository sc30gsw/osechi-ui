export const mentionsSectionId = "mentions-fields";

export const mentionsNames = {
  live: "Comment",
  office: "Receivers of the comment",
  kitchen: "Note for the kitchen",
} as const;

export const mentionsPortals = {
  live: "mentions-live-portal",
  office: "mentions-office-portal",
  kitchen: "mentions-kitchen-portal",
} as const;

export const mentionsToggles = [
  "Refuse the comment",
  "Suggest in the text",
  "Write on one line",
  "Line the list up with the field",
  "Put the list above",
  "Show the sign before a name",
  "Draw my own names",
  "Only show the comment",
  "Say the comment is missing",
  "Enlarge the comment",
  "Show four rows at most",
  "Let the office fail",
] as const;

export const kitchenToggles = ["Store an order as a short code", "Only read the note"] as const;

export const firstOrder = "Two of <miso soup>, please. ";

export const dishes = ["miso soup", "grilled mochi", "rolled omelette", "black beans"].map(
  (id) => ({ id }),
);

export const firstComment = "Hey @[Ume Sato](ume), ";

export const people = [
  { id: "ume", display: "Ume Sato" },
  { id: "matsu", display: "Matsu Ito" },
  { id: "take", display: "Take Mori" },
  { id: "jose", display: "José Mori" },
];

export const tags = ["bug", "docs", "design"].map((id) => ({ id }));
