import { peopleOf, type Person } from "#/src/sections/data-grid-component-setups.ts";

export type Member = Person & { readonly paid: boolean };

export const members: readonly Member[] = peopleOf(12).map((person, index) => ({
  ...person,
  paid: index % 3 === 0,
}));

export const dataGridConditionsId = "grid-with-conditions";

export const dataGridConditionsNames = {
  clear: "Clear filters",
  clearCity: "Clear Town filter",
  city: "Town",
  cities: "data-grid-conditions-cities",
  dollars: "data-grid-conditions-dollars",
  grid: "Members behind chips",
  kinds: "Kinds of chips",
  names: "data-grid-conditions-names",
  oneCity: "data-grid-conditions-one-city",
  owing: "Owing",
  owings: "data-grid-conditions-owings",
  owner: "Forget the owner",
  paid: "Fee paid",
  size: "Size of the chips",
} as const;
