import { defineVariables } from "#/src/variables.ts";

export const badgeVariables = defineVariables("Badge", {
  "badge-fz": { kind: "length", scale: "font-size", responsive: false },
  "badge-height": { kind: "length", responsive: false },
  "badge-padding-x": { kind: "length", responsive: false },
  "badge-radius": { kind: "length", scale: "radius", responsive: false },
});
