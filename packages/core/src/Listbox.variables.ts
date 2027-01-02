import { defineVariables } from "#/src/variables.ts";

export const listboxVariables = defineVariables("Listbox", {
  "listbox-max-height": { kind: "length", responsive: false },
  "listbox-option-fz": { kind: "length", scale: "font-size", responsive: false },
  "listbox-option-padding": { kind: "length", responsive: false },
});
