import { defineVariables } from "#/src/variables.ts";

export const flexVariables = defineVariables("Flex", {
  "flex-align": { kind: "raw", responsive: true, property: "align-items" },
  "flex-column-gap": { kind: "length", scale: "spacing", responsive: true, property: "column-gap" },
  "flex-direction": { kind: "raw", responsive: true, property: "flex-direction" },
  "flex-gap": { kind: "length", scale: "spacing", responsive: true },
  "flex-justify": { kind: "raw", responsive: true, property: "justify-content" },
  "flex-row-gap": { kind: "length", scale: "spacing", responsive: true, property: "row-gap" },
  "flex-wrap": { kind: "raw", responsive: true, property: "flex-wrap" },
});
