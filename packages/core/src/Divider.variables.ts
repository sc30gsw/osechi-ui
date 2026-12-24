import { defineVariables } from "#/src/variables.ts";

export const dividerVariables = defineVariables("Divider", {
  "divider-border-style": { kind: "raw", responsive: false },
  "divider-color": { kind: "raw", scale: "color", responsive: false },
  "divider-size": { kind: "length", scale: "divider-size", responsive: false },
});
