import { defineVariables } from "#/src/variables.ts";

export const listVariables = defineVariables("List", {
  "list-fz": { kind: "length", scale: "font-size", responsive: false },
  "list-lh": { kind: "length", scale: "line-height", responsive: false },
  "list-spacing": { kind: "length", scale: "spacing", responsive: false },
});
