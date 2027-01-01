export const swipeActionsSectionId = "swipe-inbox";

export const swipeActionsDescription = "Press the left or the right arrow for actions";

export const swipeActionsMessages = ["Ann", "Ben", "Cem", "Dee"] as const;

export type SwipeActionsMessage = (typeof swipeActionsMessages)[number];

export const swipeActionsPortals = {
  Ann: "swipe-inbox-portal-ann",
  Ben: "swipe-inbox-portal-ben",
  Cem: "swipe-inbox-portal-cem",
  Dee: "swipe-inbox-portal-dee",
} as const satisfies Record<SwipeActionsMessage, string>;

export const swipeActionsToggles = [
  "Keep every message",
  "Lock the first",
  "Hold the open row",
] as const;

export type SwipeActionsToggle = (typeof swipeActionsToggles)[number];
