import { defineVariables } from "#/src/variables.ts";

export const stackVariables = defineVariables("Stack", {
  "stack-align": { kind: "raw", responsive: false, property: "align-items" },
  "stack-gap": { kind: "length", scale: "spacing", responsive: false, property: "gap" },
  "stack-justify": { kind: "raw", responsive: false, property: "justify-content" },
});
