import type { OptionsFilter } from "@osechi/core";
import type { JSX } from "@solidjs/web";

export const selectDetailsSectionId = "selects-in-detail";

export const selectDetailsNames = {
  text: "Kind of tea",
  look: "Bowl",
  long: "Seat",
} as const;

export const selectDetailsPortals = {
  text: "select-text-portal",
  look: "select-look-portal",
  long: "select-long-portal",
} as const;

export const selectDetailsToggles = [
  "Stay shut on focus",
  "Mark the first tea",
  "Take the marked tea on leaving",
  "Find by the first letters",
  "Show two teas at most",
  "Hide the tick",
  "Line the bowls up",
  "Colour the arrow",
  "Show only the clear button",
  "Load the bowls",
  "Write the bowls in my way",
  "Show every seat at once",
  "Show more seats",
  "Take the room of the window",
  "Move to a seat smoothly",
  "Hold the seats open",
] as const;

export const teas = ["Sencha", "Matcha", "Hojicha", "Genmaicha"];

export const bowls = ["Rice bowl", "Soup bowl", "Tea bowl"];

export const seats = Array.from({ length: 40 }, (_, place) => `Seat ${place + 1}`);

export const byTheFirstLetters: OptionsFilter<string, JSX.Element> = ({ options, search, limit }) =>
  options
    .filter(
      (option) =>
        "label" in option && option.label.toLowerCase().startsWith(search.trim().toLowerCase()),
    )
    .slice(0, limit);
