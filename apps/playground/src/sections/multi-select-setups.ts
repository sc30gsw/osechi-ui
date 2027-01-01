import type { OptionsFilter } from "@osechi/core";
import type { JSX } from "@solidjs/web";

export const multiSelectSectionId = "multi-selects";

export const multiSelectNames = {
  live: "Ramen toppings",
  search: "Side dishes",
  form: "Drinks to send",
  long: "Table numbers",
} as const;

export const multiSelectPortals = {
  live: "multi-select-live-portal",
  search: "multi-select-search-portal",
  form: "multi-select-form-portal",
  long: "multi-select-long-portal",
} as const;

export const multiSelectToggles = [
  "Refuse the toppings",
  "Allow three toppings at most",
  "Hide what is chosen",
  "Let the toppings be cleared",
  "Only show the toppings",
  "Turn the toppings off",
  "Keep the pills on one line",
  "Show two pills at most",
  "Draw my own pills",
  "Say a topping is missing",
  "Enlarge the toppings",
] as const;

export const multiSelectSearchToggles = [
  "Keep the text after a choice",
  "Find a dish by its first letters",
  "Mark the first dish",
  "Stay shut on the focus",
  "Move the ticks to the end",
  "Take the ticks away",
  "Line the dishes up",
  "Write the dishes in my way",
] as const;

export const tables = Array.from({ length: 40 }, (_, place) => `Table ${place + 1}`);

export const dishesByTheFirstLetters: OptionsFilter<string, JSX.Element> = ({
  options,
  search,
  limit,
}) =>
  options
    .filter(
      (option) =>
        "label" in option && option.label.toLowerCase().startsWith(search.trim().toLowerCase()),
    )
    .slice(0, limit);
