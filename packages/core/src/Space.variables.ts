import { defineVariables } from "#/src/variables.ts";

export const spaceVariables = defineVariables("Space", {
  "space-min-height": {
    kind: "length",
    scale: "spacing",
    responsive: true,
    property: "min-height",
  },
  "space-min-width": { kind: "length", scale: "spacing", responsive: true, property: "min-width" },
});
